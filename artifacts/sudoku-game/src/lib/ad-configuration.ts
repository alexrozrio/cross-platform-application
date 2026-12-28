import { Capacitor, registerPlugin } from "@capacitor/core";
import { useEffect, useState } from "react";
import { getGetProfileQueryKey, useGetProfile } from "@workspace/api-client-react";
import { useAuth } from "../hooks/use-auth";
import { apiUrl } from "./api-base-url";

export interface AdsConfiguration {
  banner: boolean;
  interstitial: boolean;
  rewarded: boolean;
  rewardedInterstitial: boolean;
  native: boolean;
  appOpen: boolean;
}

interface AdsConfigurationPlugin {
  getConfiguration(): Promise<AdsConfiguration>;
  setAdFree(options: { adFree: boolean }): Promise<void>;
  setRemoteAdConfig(options: { banner: boolean; native: boolean }): Promise<void>;
}

const adsConfigurationPlugin =
  registerPlugin<AdsConfigurationPlugin>("AdsConfiguration");

const DISABLED_ADS_CONFIGURATION: AdsConfiguration = {
  banner: false,
  interstitial: false,
  rewarded: false,
  rewardedInterstitial: false,
  native: false,
  appOpen: false,
};

const AD_FREE_STORAGE_KEY = "sudoku-ad-free";
const REMOTE_ADS_STORAGE_KEY = "sudoku-remote-ads";
const REMOTE_ADS_FETCH_TIMEOUT_MS = 8000;

const DEFAULT_REMOTE_ADS: AdsConfiguration = {
  banner: true,
  interstitial: true,
  rewarded: true,
  rewardedInterstitial: true,
  native: true,
  appOpen: true,
};

function isAndroidAdsPlatform(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

function readAdFreeFlag(): boolean {
  try {
    return localStorage.getItem(AD_FREE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function mergeRemoteAds(value: unknown): AdsConfiguration {
  const source =
    value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const merged = { ...DEFAULT_REMOTE_ADS };
  for (const key of Object.keys(DEFAULT_REMOTE_ADS) as (keyof AdsConfiguration)[]) {
    if (typeof source[key] === "boolean") {
      merged[key] = source[key] as boolean;
    }
  }
  return merged;
}

function readRemoteAds(): AdsConfiguration {
  try {
    const raw = localStorage.getItem(REMOTE_ADS_STORAGE_KEY);
    return raw ? mergeRemoteAds(JSON.parse(raw)) : { ...DEFAULT_REMOTE_ADS };
  } catch {
    return { ...DEFAULT_REMOTE_ADS };
  }
}

function persistRemoteAds(config: AdsConfiguration): void {
  try {
    localStorage.setItem(REMOTE_ADS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Storage may be unavailable; the in-memory value still applies.
  }
  if (!isAndroidAdsPlatform()) {
    return;
  }
  void adsConfigurationPlugin
    .setRemoteAdConfig({ banner: config.banner, native: config.native })
    .catch((error: unknown) => {
      console.error("[Ads] Could not update the remote ad config:", error);
    });
}

let remoteAdsConfig: AdsConfiguration = readRemoteAds();
let remoteAdsPromise: Promise<AdsConfiguration> | null = null;

// Fetches the admin-managed runtime ad config once per app session. The last
// known value is applied immediately from localStorage so cold starts honor
// remote kill-switches before the network responds.
export function ensureRemoteAdsConfig(): Promise<AdsConfiguration> {
  if (!isAndroidAdsPlatform()) {
    return Promise.resolve(remoteAdsConfig);
  }
  if (!remoteAdsPromise) {
    remoteAdsPromise = (async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), REMOTE_ADS_FETCH_TIMEOUT_MS);
        const response = await fetch(apiUrl("/api/public-config"), {
          credentials: "include",
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (response.ok) {
          const data = (await response.json()) as { ads?: unknown };
          remoteAdsConfig = mergeRemoteAds(data?.ads);
          persistRemoteAds(remoteAdsConfig);
        }
      } catch {
        // Keep the cached config when the API is unreachable.
      }
      return remoteAdsConfig;
    })();
  }
  return remoteAdsPromise;
}

// Mirrors the profile's adFree flag into localStorage (read synchronously by
// imperative ad callers) and notifies the native side so it can hide or
// restore the banner/native placements. Only notifies native on change so a
// plain "ads enabled" state never triggers the restore path.
export function syncAdFreeFlag(adFree: boolean): void {
  const previous = readAdFreeFlag();
  try {
    localStorage.setItem(AD_FREE_STORAGE_KEY, adFree ? "1" : "0");
  } catch {
    // Storage may be unavailable; the in-memory profile value still applies.
  }
  if (adFree === previous || !isAndroidAdsPlatform()) {
    return;
  }
  void adsConfigurationPlugin
    .setAdFree({ adFree })
    .catch((error: unknown) => {
      console.error("[Ads] Could not update the ad-free flag:", error);
    });
}

function useProfileAdFree(): boolean {
  const { profileId } = useAuth();
  const { data: profile, isSuccess, isError } = useGetProfile(profileId ?? 0, {
    query: {
      queryKey: getGetProfileQueryKey(profileId ?? 0),
      enabled: profileId != null,
    },
  });
  const adFree = profile?.adFree === true;
  const profileSettled = profileId == null || isSuccess || isError;

  useEffect(() => {
    if (profileSettled) {
      syncAdFreeFlag(adFree);
    }
  }, [adFree, profileSettled]);

  return adFree;
}

export async function getAdsConfiguration(): Promise<AdsConfiguration> {
  void ensureRemoteAdsConfig();
  if (!isAndroidAdsPlatform() || readAdFreeFlag()) {
    return DISABLED_ADS_CONFIGURATION;
  }

  const configuration = await adsConfigurationPlugin.getConfiguration();
  if (
    !configuration ||
    typeof configuration.banner !== "boolean" ||
    typeof configuration.interstitial !== "boolean" ||
    typeof configuration.rewarded !== "boolean" ||
    typeof configuration.rewardedInterstitial !== "boolean" ||
    typeof configuration.native !== "boolean" ||
    typeof configuration.appOpen !== "boolean"
  ) {
    throw new Error("The native ad configuration is invalid.");
  }

  return {
    banner: configuration.banner && remoteAdsConfig.banner,
    interstitial: configuration.interstitial && remoteAdsConfig.interstitial,
    rewarded: configuration.rewarded && remoteAdsConfig.rewarded,
    rewardedInterstitial:
      configuration.rewardedInterstitial && remoteAdsConfig.rewardedInterstitial,
    native: configuration.native && remoteAdsConfig.native,
    appOpen: configuration.appOpen && remoteAdsConfig.appOpen,
  };
}

export function useAdsConfiguration(): AdsConfiguration {
  const [configuration, setConfiguration] = useState(DISABLED_ADS_CONFIGURATION);
  const adFree = useProfileAdFree();

  useEffect(() => {
    let active = true;
    void getAdsConfiguration()
      .then((loadedConfiguration) => {
        if (active) setConfiguration(loadedConfiguration);
      })
      .catch((error: unknown) => {
        console.error("[Ads] Could not load ad configuration:", error);
      });

    return () => {
      active = false;
    };
  }, []);

  return adFree ? DISABLED_ADS_CONFIGURATION : configuration;
}
