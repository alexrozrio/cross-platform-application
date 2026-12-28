import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { ShieldCheck, Megaphone, Loader2, UserCog } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePageMeta } from "@/components/page-meta";
import { useAuth } from "@/hooks/use-auth";
import {
  useGetProfile,
  getGetProfileQueryKey,
  customFetch,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FONT_SIZE_OPTIONS } from "@/hooks/use-font-size";
import { FONT_THEMES } from "@/hooks/use-font-theme";
import { IMAGE_THEMES } from "@/lib/themes";
import colourThemesConfig from "@/config/colour-themes.json";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AdsSettings {
  banner: boolean;
  native: boolean;
  interstitial: boolean;
  rewarded: boolean;
  rewardedInterstitial: boolean;
  appOpen: boolean;
}

const DEFAULT_ADS: AdsSettings = {
  banner: true,
  native: true,
  interstitial: true,
  rewarded: true,
  rewardedInterstitial: true,
  appOpen: true,
};

const ADS_FIELDS: { key: keyof AdsSettings; label: string; description: string }[] = [
  { key: "banner", label: "Banner ads", description: "Anchored banner at the bottom of the screen." },
  { key: "native", label: "Native ads", description: "Native ad card shown on the portal and game home screens." },
  { key: "interstitial", label: "Interstitial ads", description: "Full-screen ads shown after completed games." },
  { key: "rewarded", label: "Rewarded ads", description: "Opt-in ads that earn rewards (e.g. doubled login gems)." },
  { key: "rewardedInterstitial", label: "Rewarded interstitial ads", description: "Incentivized full-screen ads shown during transitions." },
  { key: "appOpen", label: "App open ads", description: "Full-screen ad shown when returning to the app." },
];

function mergeAdsSettings(value: unknown): AdsSettings {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const merged = { ...DEFAULT_ADS };
  for (const key of Object.keys(DEFAULT_ADS) as (keyof AdsSettings)[]) {
    if (typeof source[key] === "boolean") {
      merged[key] = source[key] as boolean;
    }
  }
  return merged;
}

// ─── Profile defaults ────────────────────────────────────────────────────────
// Sparse overrides applied to newly created profiles. Absent keys fall back to
// the database column defaults. Mirrors the server-side sanitizer in
// artifacts/api-server/src/utils/profile-defaults.ts.

const DEFAULT_SENTINEL = "__app_default__";

const PROFILE_BOOL_FIELDS = ["soundEnabled", "showTimer", "backgroundEnabled"] as const;
const PROFILE_GAME_MODES = ["children", "adult", "4all"] as const;
const PROFILE_FONT_SIZES = ["small", "default", "large", "extra-large"] as const;
const PROFILE_STRING_FIELDS = ["theme", "imageTheme", "fontTheme"] as const;

type ProfileDefaults = Partial<Record<(typeof PROFILE_BOOL_FIELDS)[number], boolean>> &
  Partial<Record<"gameMode", (typeof PROFILE_GAME_MODES)[number]>> &
  Partial<Record<"fontSize", (typeof PROFILE_FONT_SIZES)[number]>> &
  Partial<Record<(typeof PROFILE_STRING_FIELDS)[number], string>>;

function sanitizeProfileDefaultsClient(value: unknown): ProfileDefaults {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const src = value as Record<string, unknown>;
  const out: ProfileDefaults = {};
  for (const key of PROFILE_BOOL_FIELDS) {
    if (typeof src[key] === "boolean") out[key] = src[key];
  }
  if (typeof src.gameMode === "string" && (PROFILE_GAME_MODES as readonly string[]).includes(src.gameMode)) {
    out.gameMode = src.gameMode as ProfileDefaults["gameMode"];
  }
  if (typeof src.fontSize === "string" && (PROFILE_FONT_SIZES as readonly string[]).includes(src.fontSize)) {
    out.fontSize = src.fontSize as ProfileDefaults["fontSize"];
  }
  for (const key of PROFILE_STRING_FIELDS) {
    const v = src[key];
    if (typeof v === "string" && v.length >= 1 && v.length <= 64) out[key] = v;
  }
  return out;
}

const COLOUR_THEME_OPTIONS = (colourThemesConfig as { id: string; name: string; visible?: boolean }[])
  .filter((t) => t.visible !== false)
  .map((t) => ({ value: t.id, label: t.name }));

const BOOL_ROWS = [
  { key: "soundEnabled", label: "Sound effects", description: "Play sounds during gameplay.", appDefault: "On" },
  { key: "showTimer", label: "Show timer", description: "Display elapsed time during gameplay.", appDefault: "On" },
  { key: "backgroundEnabled", label: "Background images", description: "Show themed backgrounds behind games.", appDefault: "On" },
] as const;

function ProfileDefaultField({
  label,
  description,
  defaultLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  description: string;
  defaultLabel: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (raw: string) => void;
}) {
  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={DEFAULT_SENTINEL}>{defaultLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function Admin() {
  usePageMeta({
    title: "Admin | Play Brain Games",
    description: "Admin settings for Play Brain Games.",
    path: "/admin",
  });

  const { profileId, isSignedIn, isReady } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId ?? 0, {
    query: {
      queryKey: getGetProfileQueryKey(profileId ?? 0),
      enabled: profileId != null,
    },
  });
  const isAdmin = profile?.isAdmin === true;
  const queryClient = useQueryClient();

  const [ads, setAds] = useState<AdsSettings>({ ...DEFAULT_ADS });
  const [profileDefaults, setProfileDefaults] = useState<ProfileDefaults>({});
  const [saving, setSaving] = useState(false);
  const [savingDefaults, setSavingDefaults] = useState(false);

  const settingsQuery = useQuery<{ settings: Record<string, unknown> }>({
    queryKey: ["admin-settings"],
    queryFn: () => customFetch<{ settings: Record<string, unknown> }>("/api/admin/settings"),
    enabled: isAdmin,
    retry: false,
  });

  useEffect(() => {
    const stored = settingsQuery.data?.settings?.ads;
    if (stored !== undefined) {
      setAds(mergeAdsSettings(stored));
    }
    setProfileDefaults(sanitizeProfileDefaultsClient(settingsQuery.data?.settings?.profile_defaults));
  }, [settingsQuery.data]);

  const saveAds = async () => {
    setSaving(true);
    try {
      await customFetch("/api/admin/settings/ads", {
        method: "PUT",
        data: { value: ads },
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success("Ad settings saved");
    } catch {
      toast.error("Could not save ad settings");
    } finally {
      setSaving(false);
    }
  };

  const defaultFieldValue = (key: string) => {
    const v = (profileDefaults as Record<string, unknown>)[key];
    return v === undefined ? DEFAULT_SENTINEL : String(v);
  };

  const setProfileDefault = (key: string, raw: string, isBool = false) => {
    setProfileDefaults((prev) => {
      const next: ProfileDefaults = { ...prev };
      if (raw === DEFAULT_SENTINEL) {
        delete next[key as keyof ProfileDefaults];
      } else if (isBool) {
        (next as Record<string, unknown>)[key] = raw === "true";
      } else {
        (next as Record<string, unknown>)[key] = raw;
      }
      return next;
    });
  };

  const saveProfileDefaults = async (value: ProfileDefaults) => {
    setSavingDefaults(true);
    try {
      await customFetch("/api/admin/settings/profile_defaults", {
        method: "PUT",
        data: { value },
      });
      setProfileDefaults(value);
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success("Profile defaults saved");
    } catch {
      toast.error("Could not save profile defaults");
    } finally {
      setSavingDefaults(false);
    }
  };

  if (!isReady || profileLoading) {
    return (
      <main className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="mx-auto w-full max-w-lg px-3 pt-6 pb-8 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" /> Admin
            </CardTitle>
            <CardDescription>Sign in with Google to access the admin panel.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto w-full max-w-lg px-3 pt-6 pb-8 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" /> Admin
            </CardTitle>
            <CardDescription>This account does not have admin access.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <Link href="/profile">Back to profile</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-3 pt-4 pb-8 sm:px-6">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-card px-5 py-4 dark:border-slate-700">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-500/10">
          <ShieldCheck className="h-5 w-5 text-slate-600 dark:text-slate-300" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h1 className="font-serif text-2xl font-bold tracking-tight leading-tight sm:text-3xl">Admin</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Runtime settings — no app deployment needed</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Megaphone className="h-4 w-4" /> Ad Controls
          </CardTitle>
          <CardDescription>
            Turn ad formats off remotely. Formats disabled in the current app build stay off
            regardless. Re-enabling the banner or native card may require an app restart to
            re-appear; disabling applies immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {settingsQuery.isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading settings…
            </div>
          ) : settingsQuery.isError ? (
            <p className="text-sm text-destructive">Could not load settings.</p>
          ) : (
            <>
              {ADS_FIELDS.map(({ key, label, description }) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{description}</p>
                  </div>
                  <Switch
                    checked={ads[key]}
                    onCheckedChange={(checked) => setAds((prev) => ({ ...prev, [key]: checked }))}
                  />
                </div>
              ))}
              <Button onClick={() => void saveAds()} disabled={saving} className="w-full">
                {saving ? "Saving…" : "Save Ad Settings"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCog className="h-4 w-4" /> Profile Defaults
          </CardTitle>
          <CardDescription>
            Defaults applied when a new profile is created (first launch or sign-up).
            Existing players keep their current settings. Fields set to "App default"
            use the built-in values — changes take effect for new profiles immediately,
            no app update needed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {settingsQuery.isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading settings…
            </div>
          ) : settingsQuery.isError ? (
            <p className="text-sm text-destructive">Could not load settings.</p>
          ) : (
            <>
              {BOOL_ROWS.map(({ key, label, description, appDefault }) => (
                <ProfileDefaultField
                  key={key}
                  label={label}
                  description={description}
                  defaultLabel={`App default (${appDefault})`}
                  value={defaultFieldValue(key)}
                  options={[
                    { value: "true", label: "On" },
                    { value: "false", label: "Off" },
                  ]}
                  onChange={(raw) => setProfileDefault(key, raw, true)}
                />
              ))}
              <ProfileDefaultField
                label="Game mode"
                description="Which grid sizes are offered to new players."
                defaultLabel="App default (4 All)"
                value={defaultFieldValue("gameMode")}
                options={[
                  { value: "children", label: "Kids" },
                  { value: "adult", label: "Adult" },
                  { value: "4all", label: "4 All" },
                ]}
                onChange={(raw) => setProfileDefault("gameMode", raw)}
              />
              <ProfileDefaultField
                label="Font size"
                description="Base text size across the app."
                defaultLabel="App default (Medium)"
                value={defaultFieldValue("fontSize")}
                options={FONT_SIZE_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
                onChange={(raw) => setProfileDefault("fontSize", raw)}
              />
              <ProfileDefaultField
                label="Font theme"
                description="Typeface used across the app."
                defaultLabel="App default (Friendly)"
                value={defaultFieldValue("fontTheme")}
                options={FONT_THEMES.map((t) => ({ value: t.id, label: t.label }))}
                onChange={(raw) => setProfileDefault("fontTheme", raw)}
              />
              <ProfileDefaultField
                label="Image theme"
                description="Symbols used in games (cards, tiles, boards)."
                defaultLabel="App default (Shapes)"
                value={defaultFieldValue("imageTheme")}
                options={IMAGE_THEMES.map((t) => ({ value: t.id, label: t.name }))}
                onChange={(raw) => setProfileDefault("imageTheme", raw)}
              />
              <ProfileDefaultField
                label="Colour theme"
                description="App colour palette."
                defaultLabel="App default (Classic)"
                value={defaultFieldValue("theme")}
                options={COLOUR_THEME_OPTIONS}
                onChange={(raw) => setProfileDefault("theme", raw)}
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => void saveProfileDefaults(profileDefaults)}
                  disabled={savingDefaults}
                  className="flex-1"
                >
                  {savingDefaults ? "Saving…" : "Save Profile Defaults"}
                </Button>
                <Button
                  variant="outline"
                  disabled={savingDefaults || Object.keys(profileDefaults).length === 0}
                  onClick={() => void saveProfileDefaults({})}
                >
                  Reset all
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
