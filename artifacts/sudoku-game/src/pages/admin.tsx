import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { ShieldCheck, Megaphone, Loader2 } from "lucide-react";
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
  const [saving, setSaving] = useState(false);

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
    </main>
  );
}
