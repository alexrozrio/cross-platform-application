import React, { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ShieldCheck, Megaphone, Loader2, UserCog, Mail, PartyPopper, Calculator } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePageMeta } from "@/components/page-meta";
import { useAuth } from "@/hooks/use-auth";
import {
  useGetProfile,
  getGetProfileQueryKey,
  customFetch,
} from "@workspace/api-client-react";
import {
  SCORING_BASE_ENTRIES,
  SCORING_GAME_OPTIONS,
  SCORING_OVERRIDE_SETTING_KEY,
} from "@workspace/api-zod/scoring-catalog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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

// Mirrors the compile-time defaults in
// android/app/src/main/java/online/playbraingames/app/AdsConfiguration.java.
// The remote admin setting can turn a shipped format off, but cannot turn a
// compile-time-disabled format on for the current app build.
const BUILTIN_ADS: AdsSettings = {
  banner: true,
  native: true,
  interstitial: false,
  rewarded: false,
  rewardedInterstitial: false,
  appOpen: false,
};

const DEFAULT_ADS: AdsSettings = { ...BUILTIN_ADS };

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
    const remoteEnabled = typeof source[key] === "boolean" ? (source[key] as boolean) : true;
    // The Admin switch shows the effective state for this build, not just the
    // raw remote override. Build-disabled placements stay off even if an older
    // admin_settings row stored them as enabled.
    merged[key] = BUILTIN_ADS[key] && remoteEnabled;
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

interface EmailStatus {
  configured: boolean;
  recipientCount: number;
  segmentId: string | null;
  lastBroadcast: {
    id?: string;
    subject?: string;
    recipients?: number;
    sentAt?: string;
  } | null;
  draft: { subject?: string; html?: string; previewText?: string } | null;
}

const COLOUR_THEME_OPTIONS = (colourThemesConfig as { id: string; name: string; visible?: boolean }[])
  .filter((t) => t.visible !== false)
  .map((t) => ({ value: t.id, label: t.name }));

const BOOL_ROWS = [
  { key: "soundEnabled", label: "Sound effects", description: "Play sounds during gameplay.", appDefault: "On" },
  { key: "showTimer", label: "Show timer", description: "Display elapsed time during gameplay.", appDefault: "On" },
  { key: "backgroundEnabled", label: "Background images", description: "Show themed backgrounds behind games.", appDefault: "On" },
] as const;

function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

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

function ScoringBaseCard({ savedValue }: { savedValue: unknown }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("all");
  const [overridesOnly, setOverridesOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const source =
      savedValue && typeof savedValue === "object" && !Array.isArray(savedValue)
        ? (savedValue as Record<string, unknown>)
        : {};
    const bases =
      source.bases && typeof source.bases === "object" && !Array.isArray(source.bases)
        ? (source.bases as Record<string, unknown>)
        : source;
    const next: Record<string, string> = {};
    for (const entry of SCORING_BASE_ENTRIES) {
      const value = bases[entry.key];
      if (value !== undefined && value !== null && value !== "") {
        next[entry.key] = String(value);
      }
    }
    setDraft(next);
  }, [savedValue]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return SCORING_BASE_ENTRIES.filter((entry) => gameFilter === "all" || entry.game === gameFilter)
      .filter((entry) => !overridesOnly || Boolean(draft[entry.key]?.trim()))
      .filter((entry) => {
        if (!query) return true;
        return `${entry.gameLabel} ${entry.levelLabel} ${entry.key}`.toLowerCase().includes(query);
      });
  }, [search, gameFilter, overridesOnly, draft]);

  const overrideCount = SCORING_BASE_ENTRIES.filter((entry) => draft[entry.key]?.trim()).length;

  const save = async (reset = false) => {
    if (reset && !window.confirm("Reset every custom base-point value back to the built-in defaults?")) {
      return;
    }
    setSaving(true);
    try {
      const bases: Record<string, number> = {};
      if (!reset) {
        for (const entry of SCORING_BASE_ENTRIES) {
          const raw = draft[entry.key]?.trim();
          if (!raw) continue;
          const value = Number(raw);
          if (Number.isFinite(value) && value >= 0) {
            bases[entry.key] = Math.round(value);
          }
        }
      }
      await customFetch(`/api/admin/settings/${SCORING_OVERRIDE_SETTING_KEY}`, {
        method: "PUT",
        data: { value: { bases } },
      });
      if (reset) setDraft({});
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success(reset ? "Scoring overrides reset to defaults" : "Scoring base points saved");
    } catch {
      toast.error("Could not save scoring base points");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="h-4 w-4" /> Scoring Base Points
        </CardTitle>
        <CardDescription>
          Override the default base points for every game and level. Leave a field blank to use the
          built-in value. Changes apply to newly submitted scores immediately; historical scores and
          leaderboard rows are not rewritten.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search game, level, or key…"
            aria-label="Search scoring rows"
          />
          <Select value={gameFilter} onValueChange={setGameFilter}>
            <SelectTrigger aria-label="Filter by game">
              <SelectValue placeholder="All games" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="all">All games</SelectItem>
              {SCORING_GAME_OPTIONS.map((game) => (
                <SelectItem key={game.game} value={game.game}>{game.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={overridesOnly} onCheckedChange={setOverridesOnly} />
            Show overridden rows only
          </label>
          <span className="text-xs font-semibold text-muted-foreground">
            {overrideCount} custom value{overrideCount === 1 ? "" : "s"} · showing {filteredEntries.length} / {SCORING_BASE_ENTRIES.length}
          </span>
        </div>

        <div className="max-h-[65vh] overflow-auto rounded-lg border">
          <table className="w-full min-w-[680px] border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-muted text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-semibold">Game</th>
                <th className="px-3 py-2 font-semibold">Level / size</th>
                <th className="px-3 py-2 text-right font-semibold">Par</th>
                <th className="px-3 py-2 text-right font-semibold">Default</th>
                <th className="px-3 py-2 text-right font-semibold">Override</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry) => {
                const raw = draft[entry.key] ?? "";
                const isCustom = raw.trim() !== "";
                return (
                  <tr key={entry.key} className="border-t border-border align-middle">
                    <td className="px-3 py-1.5 font-medium text-foreground">{entry.gameLabel}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{entry.levelLabel}</td>
                    <td className="px-3 py-1.5 text-right font-mono text-muted-foreground">{entry.parSeconds}s</td>
                    <td className="px-3 py-1.5 text-right font-mono text-muted-foreground">{entry.defaultBase}</td>
                    <td className="px-3 py-1.5 text-right">
                      <Input
                        type="number"
                        min={0}
                        max={1_000_000}
                        step={1}
                        value={raw}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, [entry.key]: event.target.value }))
                        }
                        placeholder={String(entry.defaultBase)}
                        aria-label={`Override ${entry.gameLabel} ${entry.levelLabel} base points`}
                        className={`h-8 w-24 text-right font-mono text-xs ${isCustom ? "border-primary/60 bg-primary/5 font-bold" : ""}`}
                      />
                    </td>
                  </tr>
                );
              })}
              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                    No scoring rows match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={() => void save(false)} disabled={saving} className="flex-1">
            {saving ? "Saving…" : "Save Base Point Overrides"}
          </Button>
          <Button
            variant="outline"
            disabled={saving || overrideCount === 0}
            onClick={() => void save(true)}
          >
            Reset all to defaults
          </Button>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          The performance curve remains unchanged: completed rounds normally score 0.60×–1.20× the
          selected base, while incomplete rounds use 25% × progress. These fields change only the base.
        </p>
      </CardContent>
    </Card>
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
  const [emailSubject, setEmailSubject] = useState("");
  const [emailHtml, setEmailHtml] = useState("");
  const [emailPreviewText, setEmailPreviewText] = useState("");
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [savingEmailDraft, setSavingEmailDraft] = useState(false);
  const [festiveEnabled, setFestiveEnabled] = useState(false);
  const [festiveName, setFestiveName] = useState("");
  const [festiveStart, setFestiveStart] = useState("");
  const [festiveEnd, setFestiveEnd] = useState("");
  const [festiveGems, setFestiveGems] = useState<[string, string, string]>(["50", "30", "15"]);
  const [festiveFrameUrl, setFestiveFrameUrl] = useState("");
  const [festiveBgUrl, setFestiveBgUrl] = useState("");
  const [savingFestive, setSavingFestive] = useState(false);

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

    const festive = settingsQuery.data?.settings?.festive_event;
    if (festive && typeof festive === "object" && !Array.isArray(festive)) {
      const f = festive as Record<string, unknown>;
      setFestiveEnabled(f.enabled === true);
      setFestiveName(typeof f.name === "string" ? f.name : "");
      setFestiveStart(typeof f.startDate === "string" ? isoToLocalInput(f.startDate) : "");
      setFestiveEnd(typeof f.endDate === "string" ? isoToLocalInput(f.endDate) : "");
      if (Array.isArray(f.gems)) {
        setFestiveGems([
          String(f.gems[0] ?? 50),
          String(f.gems[1] ?? 30),
          String(f.gems[2] ?? 15),
        ]);
      }
      setFestiveFrameUrl(typeof f.frameImageUrl === "string" ? f.frameImageUrl : "");
      setFestiveBgUrl(typeof f.backgroundImageUrl === "string" ? f.backgroundImageUrl : "");
    }
  }, [settingsQuery.data]);

  const emailStatusQuery = useQuery<EmailStatus>({
    queryKey: ["admin-email-status"],
    queryFn: () => customFetch<EmailStatus>("/api/admin/email/status"),
    enabled: isAdmin,
    retry: false,
  });

  useEffect(() => {
    const draft = emailStatusQuery.data?.draft;
    if (draft) {
      setEmailSubject(draft.subject ?? "");
      setEmailHtml(draft.html ?? "");
      setEmailPreviewText(draft.previewText ?? "");
    }
  }, [emailStatusQuery.data]);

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

  const saveEmailDraft = async () => {
    setSavingEmailDraft(true);
    try {
      await customFetch("/api/admin/settings/email_broadcast_draft", {
        method: "PUT",
        data: {
          value: {
            subject: emailSubject,
            html: emailHtml,
            previewText: emailPreviewText,
          },
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-email-status"] });
      toast.success("Email draft saved");
    } catch {
      toast.error("Could not save email draft");
    } finally {
      setSavingEmailDraft(false);
    }
  };

  const sendEmailBroadcast = async () => {
    if (!emailSubject.trim() || !emailHtml.trim()) {
      toast.error("Subject and HTML body are required");
      return;
    }
    const recipients = emailStatusQuery.data?.recipientCount ?? 0;
    if (
      !window.confirm(
        `Send this email to ${recipients} registered user${recipients === 1 ? "" : "s"}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setSendingEmail(true);
    try {
      const res = await customFetch<{ ok: boolean; recipients: number }>(
        "/api/admin/email/broadcast",
        {
          method: "POST",
          data: {
            subject: emailSubject.trim(),
            html: emailHtml,
            previewText: emailPreviewText.trim() || undefined,
          },
        },
      );
      toast.success(`Broadcast sent to ${res.recipients} recipient${res.recipients === 1 ? "" : "s"}`);
      await queryClient.invalidateQueries({ queryKey: ["admin-email-status"] });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Broadcast failed";
      toast.error(message);
    } finally {
      setSendingEmail(false);
    }
  };

  const festivePhase = (() => {
    if (!festiveEnabled) return "disabled";
    const start = localInputToIso(festiveStart);
    const end = localInputToIso(festiveEnd);
    if (!start || !end) return "invalid";
    const now = Date.now();
    if (now < new Date(start).getTime()) return "upcoming";
    if (now < new Date(end).getTime()) return "active";
    return "ended";
  })();

  const saveFestiveEvent = async () => {
    const startIso = localInputToIso(festiveStart);
    const endIso = localInputToIso(festiveEnd);
    if (!festiveName.trim()) {
      toast.error("Event name is required");
      return;
    }
    if (!startIso || !endIso || new Date(startIso) >= new Date(endIso)) {
      toast.error("Choose a valid start and end date");
      return;
    }
    const gems = festiveGems.map((g) => {
      const n = parseInt(g, 10);
      return Number.isFinite(n) && n >= 0 ? Math.min(n, 100000) : 0;
    }) as [number, number, number];

    setSavingFestive(true);
    try {
      await customFetch("/api/admin/settings/festive_event", {
        method: "PUT",
        data: {
          value: {
            enabled: festiveEnabled,
            name: festiveName.trim(),
            startDate: startIso,
            endDate: endIso,
            gems,
            frameImageUrl: festiveFrameUrl.trim() || null,
            backgroundImageUrl: festiveBgUrl.trim() || null,
          },
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success("Festive event saved");
    } catch {
      toast.error("Could not save festive event");
    } finally {
      setSavingFestive(false);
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
            Switches show the effective state for the shipped app: the build’s native ad constants
            combined with the remote setting. Use them to turn supported formats off remotely.
            Formats marked “Disabled in app build” are compiled out and cannot be enabled from the
            server. Re-enabling the banner or native card may require an app restart to re-appear;
            disabling applies immediately.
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
              {ADS_FIELDS.map(({ key, label, description }) => {
                const builtInEnabled = BUILTIN_ADS[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-4 rounded-lg border p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">{label}</p>
                        {!builtInEnabled && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Disabled in app build
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
                      {!builtInEnabled && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          This placement is compiled out of the current Android build, so the remote switch cannot enable it.
                        </p>
                      )}
                    </div>
                    <Switch
                      checked={ads[key]}
                      disabled={!builtInEnabled}
                      onCheckedChange={(checked) => setAds((prev) => ({ ...prev, [key]: checked }))}
                    />
                  </div>
                );
              })}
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
                description="Which levels and grid sizes are offered to new players."
                defaultLabel="App default (4 All)"
                value={defaultFieldValue("gameMode")}
                options={[
                  { value: "children", label: "Starter" },
                  { value: "adult", label: "Game Master" },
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

      <ScoringBaseCard savedValue={settingsQuery.data?.settings?.[SCORING_OVERRIDE_SETTING_KEY]} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4" /> Email Broadcast
          </CardTitle>
          <CardDescription>
            Send a marketing email to all registered users via Resend Broadcasts.
            Broadcasts are unlimited on the free plan but capped at 1,000 contacts
            per month — they do not use the transactional email quota.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {emailStatusQuery.isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading email status…
            </div>
          ) : emailStatusQuery.isError ? (
            <p className="text-sm text-destructive">Could not load email status.</p>
          ) : (
            <>
              {!emailStatusQuery.data?.configured && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  RESEND_API_KEY is not configured on the API server — broadcasts will fail until it is set.
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{emailStatusQuery.data?.recipientCount ?? 0}</span>{" "}
                registered user{(emailStatusQuery.data?.recipientCount ?? 0) === 1 ? "" : "s"} with an email on file
                will receive this broadcast.
                {(emailStatusQuery.data?.recipientCount ?? 0) > 1000 && (
                  <span className="mt-1 block text-amber-600 dark:text-amber-400">
                    Warning: this exceeds the free plan's 1,000 marketing contacts per month.
                  </span>
                )}
              </p>
              {emailStatusQuery.data?.lastBroadcast && (
                <p className="text-xs text-muted-foreground">
                  Last broadcast: &ldquo;{emailStatusQuery.data.lastBroadcast.subject}&rdquo; —{" "}
                  {emailStatusQuery.data.lastBroadcast.recipients ?? "?"} recipients,{" "}
                  {emailStatusQuery.data.lastBroadcast.sentAt
                    ? new Date(emailStatusQuery.data.lastBroadcast.sentAt).toLocaleString()
                    : ""}
                </p>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email-subject">Subject</Label>
                <Input
                  id="email-subject"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="e.g. A gift inside for you!"
                  maxLength={200}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email-preview">Preview text (optional)</Label>
                <Input
                  id="email-preview"
                  value={emailPreviewText}
                  onChange={(e) => setEmailPreviewText(e.target.value)}
                  placeholder="Short snippet shown in inbox previews"
                  maxLength={200}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="email-html">HTML body</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEmailPreviewOpen((v) => !v)}
                  >
                    {emailPreviewOpen ? "Edit HTML" : "Preview"}
                  </Button>
                </div>
                {emailPreviewOpen ? (
                  <div className="rounded-lg border bg-white">
                    <iframe
                      title="Email preview"
                      sandbox=""
                      srcDoc={emailHtml}
                      className="h-96 w-full rounded-lg"
                    />
                  </div>
                ) : (
                  <Textarea
                    id="email-html"
                    value={emailHtml}
                    onChange={(e) => setEmailHtml(e.target.value)}
                    placeholder={"<!DOCTYPE html>\n<html>\n  <body>\n    <h1>Hello!</h1>\n    …\n  </body>\n</html>"}
                    className="min-h-48 font-mono text-xs"
                  />
                )}
                <p className="text-xs text-muted-foreground">
                  Paste a full HTML document. Use inline styles for reliable rendering across email clients.
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={savingEmailDraft}
                  onClick={() => void saveEmailDraft()}
                >
                  {savingEmailDraft ? "Saving…" : "Save draft"}
                </Button>
                <Button
                  disabled={sendingEmail || !emailStatusQuery.data?.configured}
                  onClick={() => void sendEmailBroadcast()}
                  className="flex-1"
                >
                  {sendingEmail ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Syncing contacts & sending…
                    </>
                  ) : (
                    "Send broadcast now"
                  )}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PartyPopper className="h-4 w-4" /> Festive Event Leaderboard
          </CardTitle>
          <CardDescription>
            Run a timed event leaderboard. While active, it replaces the All-Time tab
            on the leaderboard screen (default view). When it ends, the top 3 players
            automatically receive festival badges and the gems below — no action needed.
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
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">Enable event</p>
                  <p className="text-xs text-muted-foreground">
                    Status:{" "}
                    <span className="font-semibold">
                      {festivePhase === "active"
                        ? "Live now"
                        : festivePhase === "upcoming"
                          ? "Scheduled"
                          : festivePhase === "ended"
                            ? "Ended (awaiting prizes)"
                            : festivePhase === "invalid"
                              ? "Invalid dates"
                              : "Disabled"}
                    </span>
                  </p>
                </div>
                <Switch checked={festiveEnabled} onCheckedChange={setFestiveEnabled} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="festive-name">Event name</Label>
                <Input
                  id="festive-name"
                  value={festiveName}
                  onChange={(e) => setFestiveName(e.target.value)}
                  placeholder="e.g. Diwali Bash"
                  maxLength={80}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="festive-start">Start</Label>
                  <Input
                    id="festive-start"
                    type="datetime-local"
                    value={festiveStart}
                    onChange={(e) => setFestiveStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="festive-end">End</Label>
                  <Input
                    id="festive-end"
                    type="datetime-local"
                    value={festiveEnd}
                    onChange={(e) => setFestiveEnd(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Gem prizes (1st / 2nd / 3rd)</Label>
                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((i) => (
                    <Input
                      key={i}
                      type="number"
                      min={0}
                      value={festiveGems[i]}
                      onChange={(e) =>
                        setFestiveGems((prev) => {
                          const next: [string, string, string] = [...prev];
                          next[i] = e.target.value;
                          return next;
                        })
                      }
                      placeholder={["50", "30", "15"][i]}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Defaults shown are examples — weekly pays 20/10/5, monthly 25/15/10.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="festive-frame">Frame / border image URL (optional)</Label>
                <Input
                  id="festive-frame"
                  value={festiveFrameUrl}
                  onChange={(e) => setFestiveFrameUrl(e.target.value)}
                  placeholder="https://…/diwali-frame.png"
                />
                {/^https?:\/\/|^\//.test(festiveFrameUrl.trim()) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={festiveFrameUrl.trim()} alt="Frame preview" className="h-16 rounded-lg border object-cover" />
                )}
                <p className="text-xs text-muted-foreground">
                  Decorative border around the leaderboard card — the image's edges are used as the frame, so any rectangular festive image works (transparent center not required). e.g. /festive/pongal-border-overlay.webp
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="festive-bg">Background image URL (optional)</Label>
                <Input
                  id="festive-bg"
                  value={festiveBgUrl}
                  onChange={(e) => setFestiveBgUrl(e.target.value)}
                  placeholder="https://…/festive-bg.jpg"
                />
                {/^https?:\/\/|^\//.test(festiveBgUrl.trim()) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={festiveBgUrl.trim()} alt="Background preview" className="h-16 rounded-lg border object-cover" />
                )}
                <p className="text-xs text-muted-foreground">
                  Backdrop shown behind the festive leaderboard card and banner. e.g. /festive/pongal-background.webp
                </p>
              </div>

              <Button onClick={() => void saveFestiveEvent()} disabled={savingFestive} className="w-full">
                {savingFestive ? "Saving…" : "Save Festive Event"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
