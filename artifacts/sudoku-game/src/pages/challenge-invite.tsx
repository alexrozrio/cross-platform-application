import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Swords,
  Copy,
  Share2,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  RotateCcw,
  Gamepad2,
} from "lucide-react";
import { toast } from "sonner";
import { usePageMeta } from "@/components/page-meta";
import { getLevelFromXp } from "@/lib/levels";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { ShareCardPreview } from "@/components/share-card-preview";
import { appShareUrlForPath } from "@/lib/app-links";
import {
  inviteGameMeta,
  inviteShareText,
  reChallengePayload,
  type InviteRecord,
} from "@/lib/challenge-invite-meta";

// ─── Share Sheet ──────────────────────────────────────────────────────────────

function ShareSheet({
  open,
  onClose,
  shareUrl,
  text,
}: {
  open: boolean;
  onClose: () => void;
  shareUrl: string;
  text: string;
}) {
  const [copied, setCopied] = useState(false);
  const shareCard = {
    title: "Brain Games Challenge",
    lines: [text, "Accept the invite and play!"],
    shareText: `${text}\n${shareUrl}`,
    shareUrl,
    accent: "#8b7cf6",
    filename: "brain-games-challenge.png",
  };

  const copy = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      toast.success("Link copied!");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;

  const nativeShare = () => {
    void shareImage();
  };

  const shareImage = async () => {
    try {
      const result = await shareOrDownloadShareCard(shareCard);
      if (result === "downloaded") {
        toast.success("Challenge link copied — paste it into your message!", { duration: 3000 });
      }
    } catch {
      toast.error("Could not share the challenge");
    }
  };

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(text + "\n" + shareUrl)}`;
  const telegram = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain p-4 sm:max-w-sm sm:p-6">
        <DialogHeader className="pr-10">
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-primary" /> Share Challenge
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-1">
          <ShareCardPreview data={shareCard} />
          {/* Link preview */}
          <div className="flex items-center gap-2 rounded-lg border bg-muted px-3 py-2 text-xs font-mono break-all text-muted-foreground">
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-primary" />
            <span className="min-w-0 truncate">{shareUrl}</span>
          </div>

          {/* Share buttons */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border bg-[#25D366] text-white font-semibold text-sm py-2.5 hover:opacity-90 transition-opacity"
            >
              {/* WhatsApp SVG */}
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              WhatsApp
            </a>

            <a
              href={telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border bg-[#26A5E4] text-white font-semibold text-sm py-2.5 hover:opacity-90 transition-opacity"
            >
              {/* Telegram SVG */}
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
              Telegram
            </a>

            {canNativeShare && (
              <Button
                variant="outline"
                className="col-span-2 gap-2"
                onClick={nativeShare}
              >
                <Share2 className="w-4 h-4" />
                Share via…
              </Button>
            )}
            <Button
              variant="outline"
              className={`${canNativeShare ? "" : "col-span-2"} gap-2`}
              onClick={copy}
            >
              {copied ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copied ? "Copied!" : "Copy link"}
            </Button>
          </div>

          <p className="text-[11px] text-muted-foreground text-center">
            Anyone can accept an open challenge link. A challenge sent to a specific player can only be accepted by that player. Unaccepted challenges expire after 7 days.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ src, name, size = 16 }: { src: string | null; name: string; size?: number }) {
  const s = `w-${size} h-${size}`;
  if (src)
    return <img src={src} alt={name} className={`${s} rounded-full object-cover ring-2 ring-border`} />;
  return (
    <div className={`${s} rounded-full bg-primary/10 flex items-center justify-center ring-2 ring-border`}>
      <span className="text-primary font-bold text-lg">{name.charAt(0).toUpperCase()}</span>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ChallengeInvitePage({ token }: { token: string }) {
  const { profileId, isReady, isSignedIn } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  usePageMeta({
    title: "Puzzle Challenge Invitation | Play Brain Games . Online",
    description:
      "Open a shared game challenge invitation and compete on Play Brain Games . Online.",
    path: `/invite/${token}`,
  });
  const [showShare, setShowShare] = useState(false);
  const [declined, setDeclined] = useState(false);

  const { data: invite, isLoading, error } = useQuery<InviteRecord>({
    queryKey: ["invite", token],
    queryFn: () => customFetch<InviteRecord>(`/api/invite/${token}`),
    retry: false,
  });

  const meta = inviteGameMeta(invite?.type);
  const gameName = meta?.name ?? "Game";

  // Jigsaw has its own dedicated invite page — forward there.
  useEffect(() => {
    if (invite?.type === "jigsaw") {
      setLocation(`/jigsaw-invite/${token}`);
    }
  }, [invite?.type, token, setLocation]);

  const isMyChallenge = invite?.challengerId === profileId;
  const reChallengeTargetId = isMyChallenge
    ? invite?.challengedId ?? null
    : invite?.challengerId ?? null;
  const reChallengeTargetName = isMyChallenge
    ? invite?.challengedUsername ?? "your friend"
    : invite?.challengerUsername ?? "your friend";

  // sudoku/memory accept through the unified invite endpoints; every other
  // game responds via its own challenge endpoint.
  const usesUnifiedEndpoint = invite?.type === "sudoku" || invite?.type === "memory";

  const respondViaGameEndpoint = (action: "accept" | "decline") => {
    if (!invite || !meta) throw new Error("Unknown challenge type");
    return customFetch<{ gameId?: number; challengerGameId?: number | null } & InviteRecord>(
      `${meta.apiPath}/${invite.id}/respond`,
      { method: meta.respondMethod, data: { profileId, action } },
    );
  };

  const acceptMutation = useMutation({
    mutationFn: async () => {
      if (usesUnifiedEndpoint) {
        return customFetch<{ type: string; gameId: number; gridSize?: number }>(`/api/invite/${token}/accept`, {
          method: "POST",
          data: { profileId },
        });
      }
      return respondViaGameEndpoint("accept");
    },
    onSuccess: (result) => {
      toast.success("Challenge accepted! Good luck! 🎮");
      if (!invite) return;
      if (usesUnifiedEndpoint) {
        const r = result as { type: string; gameId: number; gridSize?: number };
        setLocation(r.type === "sudoku" ? `/game/${r.gameId}` : `/memory?duelGameId=${r.gameId}&gridSize=${r.gridSize ?? 4}`);
        return;
      }
      const gameId = (result as { gameId?: number }).gameId;
      if (gameId && meta) {
        setLocation(meta.playUrl(invite, gameId));
      } else {
        setLocation("/challenges");
      }
    },
    onError: (err: Error) => {
      void queryClient.invalidateQueries({ queryKey: ["invite", token] });
      toast.error(err.message ?? "Failed to accept challenge");
    },
  });

  const declineMutation = useMutation({
    mutationFn: async () => {
      if (usesUnifiedEndpoint) {
        return customFetch(`/api/invite/${token}/decline`, {
          method: "POST",
          data: { profileId },
        });
      }
      return respondViaGameEndpoint("decline");
    },
    onSuccess: () => {
      setDeclined(true);
      toast("Challenge declined.");
      void queryClient.invalidateQueries({ queryKey: ["invite", token] });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ["invite", token] });
      toast.error("Failed to decline challenge");
    },
  });

  const reChallengeMutation = useMutation({
    mutationFn: () => {
      if (
        !invite ||
        invite.status !== "expired" ||
        typeof profileId !== "number" ||
        typeof reChallengeTargetId !== "number" ||
        !invite.type ||
        !meta
      ) {
        throw new Error("Guest play is still being prepared.");
      }
      const payload = reChallengePayload(invite.type, invite, profileId, reChallengeTargetId);
      if (!payload) throw new Error("This challenge cannot be re-sent.");
      return customFetch<{ gameId?: number; challengerGameId?: number | null }>(meta.apiPath, {
        method: "POST",
        data: payload,
      });
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["challenges"] });
      toast.success(`A new ${gameName} challenge was sent to ${reChallengeTargetName}.`, {
        description: "You can play now as a guest while they decide.",
      });
      const gameId = result.gameId ?? result.challengerGameId ?? null;
      setLocation(gameId && invite && meta ? meta.playUrl(invite, gameId) : "/challenges");
    },
    onError: (err: Error) => toast.error(err.message || "Could not send the new challenge"),
  });

  const isTargeted = invite?.challengedId !== null && invite?.challengedId !== undefined && invite?.challengedId !== profileId;
  const canReChallenge =
    invite?.status === "expired" &&
    isReady &&
    typeof profileId === "number" &&
    typeof reChallengeTargetId === "number" &&
    reChallengeTargetId !== profileId &&
    (!isTargeted || isMyChallenge) &&
    !!invite.type &&
    invite.type !== "jigsaw";
  const isReChallenging = reChallengeMutation.isPending;
  const shareUrl = appShareUrlForPath(`/invite/${encodeURIComponent(token)}`);

  const shareText = invite
    ? inviteShareText(invite.type ?? "", invite, invite.challengerUsername ?? "A friend")
    : "";

  const level = getLevelFromXp(invite?.challengerXp ?? 0);
  const chips = invite && meta ? meta.chips(invite) : [];

  if (invite?.type === "jigsaw") {
    return (
      <div className="max-w-sm mx-auto w-full pt-16 text-center space-y-4">
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-sm mx-auto w-full space-y-4 pt-8">
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !invite) {
    return (
      <div className="max-w-sm mx-auto w-full pt-16 text-center space-y-4">
        <XCircle className="w-12 h-12 text-muted-foreground mx-auto" />
        <h2 className="text-xl font-bold">Challenge not found</h2>
        <p className="text-sm text-muted-foreground">
          This invite link may be invalid or has expired.
        </p>
        <Button onClick={() => setLocation("/challenges")}>View challenges</Button>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto w-full space-y-6 pt-4 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-card border border-border rounded-2xl px-5 py-4 text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-semibold border border-rose-200 dark:border-rose-800">
          {invite.status === "expired" ? (
            <>
              <Clock className="w-3.5 h-3.5" /> Expired Invite
            </>
          ) : (
            <>
              <Swords className="w-3.5 h-3.5" /> Challenge Invite
            </>
          )}
        </div>
        <h1 className="text-2xl font-serif font-bold tracking-tight">
          {invite.status === "expired" ? "This challenge has expired" : "You've been challenged!"}
        </h1>
      </div>

      {/* Challenge card */}
      <Card className="overflow-hidden shadow-lg border-2">
        {/* Gradient header */}
        <div className="px-6 py-5 flex flex-col items-center gap-3 bg-gradient-to-br from-primary/10 to-primary/5">
          <Avatar src={invite.challengerAvatar ?? null} name={invite.challengerUsername ?? "Player"} size={16} />
          <div className="text-center">
            <p className="font-bold text-lg leading-tight">{invite.challengerUsername ?? "Player"}</p>
            <p
              className="text-xs font-semibold mt-0.5"
              style={{ color: level.color !== "#fff" ? level.color : undefined }}
            >
              {level.name}
            </p>
          </div>

          {/* Game type + settings */}
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
              <Gamepad2 className="w-3.5 h-3.5" /> {gameName}
            </span>
            {chips.map((chip) => (
              <span key={chip} className="text-xs px-2 py-1 rounded-full border bg-muted font-medium capitalize">
                {chip}
              </span>
            ))}
          </div>
        </div>

        <CardContent className="px-5 py-4 space-y-4">
          {invite.status === "pending" && (
            <p className="text-center text-xs text-muted-foreground">
              This invitation expires 7 days after it was created if nobody accepts. You can
              accept as a guest—no sign-in is required. If it expires, you can still play solo
              or send a fresh challenge.
            </p>
          )}
          {/* Status / action area */}
          {invite.status === "expired" ? (
            <div className="space-y-3 py-2 text-center">
              <Clock className="mx-auto h-9 w-9 text-amber-500" />
              <p className="font-semibold">This invitation was not accepted within 7 days.</p>
              <p className="text-sm text-muted-foreground">
                The original challenge can no longer be accepted.
              </p>
              <div className="grid gap-2 pt-1">
                <Button
                  className="w-full gap-2"
                  onClick={() =>
                    setLocation(invite.type === "odd-image" ? "/odd-images" : `/${invite.type ?? "challenges"}`)
                  }
                >
                  <Gamepad2 className="h-4 w-4" />
                  Play {gameName} as a guest
                </Button>
                {canReChallenge && (
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    disabled={isReChallenging}
                    onClick={() => reChallengeMutation.mutate()}
                  >
                    <RotateCcw className="h-4 w-4" />
                    {isReChallenging
                      ? "Sending new challenge…"
                      : `Challenge ${reChallengeTargetName} again`}
                  </Button>
                )}
              </div>
              {invite.status === "expired" && !isReady && (
                <p className="text-xs text-muted-foreground">Preparing guest play…</p>
              )}
            </div>
          ) : invite.status !== "pending" || declined ? (
            <div className="text-center py-4 space-y-2">
              {(invite.status === "accepted" || (invite.status === "pending" && !declined)) ? (
                <>
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto" />
                  <p className="font-semibold">Challenge accepted!</p>
                  <p className="text-xs text-muted-foreground">Head to your challenges to play.</p>
                  <Button size="sm" onClick={() => setLocation("/challenges")}>
                    View challenges
                  </Button>
                </>
              ) : invite.status === "declined" || declined ? (
                <>
                  <XCircle className="w-8 h-8 text-muted-foreground mx-auto" />
                  <p className="font-semibold text-muted-foreground">Challenge declined</p>
                </>
              ) : invite.status === "completed" ? (
                <>
                  <CheckCircle className="w-8 h-8 text-amber-500 mx-auto" />
                  <p className="font-semibold">Challenge completed</p>
                  <Button size="sm" onClick={() => setLocation("/challenges")}>
                    View result
                  </Button>
                </>
              ) : null}
            </div>
          ) : !isReady || !profileId ? (
            /* Set up the device guest profile before accepting */
            <div className="text-center space-y-3 py-2">
              <p className="text-sm text-muted-foreground">
                Setting up guest play…
              </p>
              <p className="text-xs text-muted-foreground">
                You can accept this challenge without signing in.
              </p>
            </div>
          ) : isMyChallenge ? (
            /* Own challenge */
            <div className="text-center space-y-3 py-2">
              <p className="text-sm text-muted-foreground">This is your own challenge.</p>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setShowShare(true)}>
                <Share2 className="w-4 h-4" /> Share this challenge
              </Button>
            </div>
          ) : isTargeted ? (
            /* Specific user challenge, wrong user */
            <div className="text-center space-y-2 py-2">
              <Clock className="w-8 h-8 text-muted-foreground mx-auto" />
              <p className="font-semibold">This challenge was sent to {invite.challengedUsername}</p>
              <p className="text-xs text-muted-foreground">You're not the intended recipient.</p>
            </div>
          ) : (
            /* Open challenge — guests and signed-in players can accept */
            <div className="space-y-3">
              <p className="text-sm text-center text-muted-foreground">
                Beat <strong>{invite.challengerUsername}</strong>'s score to win <strong>10 gems 💎</strong>
              </p>
              {!isSignedIn && (
                <p className="text-xs text-center text-muted-foreground">
                  Playing as a guest is fine. Sign in is optional and only syncs your progress across devices.
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => declineMutation.mutate()}
                  disabled={declineMutation.isPending || acceptMutation.isPending}
                >
                  Decline
                </Button>
                <Button
                  className="flex-1 gap-2"
                  onClick={() => acceptMutation.mutate()}
                  disabled={acceptMutation.isPending || declineMutation.isPending}
                >
                  {acceptMutation.isPending ? (
                    <span className="animate-spin">⏳</span>
                  ) : (
                    <Swords className="w-4 h-4" />
                  )}
                  Accept & Play
                </Button>
              </div>
            </div>
          )}

          {/* Share button (always visible for non-declined/completed) */}
          {invite.status === "pending" && !declined && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-2 text-muted-foreground text-xs"
              onClick={() => setShowShare(true)}
            >
              <Share2 className="w-3.5 h-3.5" />
              Share this challenge link
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Badge row */}
      {invite.status !== "expired" && (
        <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <Badge variant="outline" className="gap-1 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40">
            🏆 Winner gets 10 gems
          </Badge>
          <Badge variant="outline" className="gap-1 bg-card">
            ⚡ Score more points to win
          </Badge>
        </div>
      )}

      <ShareSheet
        open={showShare}
        onClose={() => setShowShare(false)}
        shareUrl={shareUrl}
        text={shareText}
      />
    </div>
  );
}
