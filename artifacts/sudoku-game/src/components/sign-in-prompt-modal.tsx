import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetProfile,
  getGetProfileQueryKey,
  useUpdateProfile,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { startGoogleSignIn } from "@/lib/native-auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader as Loader2 } from "lucide-react";
import { toast } from "sonner";

const HAS_SIGNED_IN_KEY = "sudoku-has-signed-in";
const SNOOZE_KEY = "sudoku-sign-in-prompt-snoozed-until";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

const USERNAME_MIN = 2;
const USERNAME_MAX = 30;

export function SignInPromptModal() {
  const { isReady, isAuthLoaded, isSignedIn, profileId } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"signin" | "username">("signin");
  const [signingIn, setSigningIn] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);

  const { data: profile } = useGetProfile(profileId as number, {
    query: {
      queryKey: getGetProfileQueryKey(profileId as number),
      enabled: !!profileId,
    },
  });
  const updateProfile = useUpdateProfile();
  const queryClient = useQueryClient();

  useEffect(() => {
    // isReady can be true from a cached profile id before /api/auth/user has
    // resolved — wait for the auth check, and close if sign-in lands meanwhile.
    if (isSignedIn) { setOpen(false); return; }
    if (!isReady || !isAuthLoaded) return;
    const hasSignedInBefore = localStorage.getItem(HAS_SIGNED_IN_KEY) === "true";
    const snoozedUntil = Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
    if (hasSignedInBefore && Date.now() >= snoozedUntil) {
      setOpen(true);
    }
  }, [isReady, isAuthLoaded, isSignedIn]);

  const snooze = () => localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));

  const closeAndSnooze = () => {
    snooze();
    setOpen(false);
    setStep("signin");
  };

  const handleContinueWithout = () => {
    if (profileId) {
      setUsernameDraft(profile?.username ?? "");
      setStep("username");
      return;
    }
    closeAndSnooze();
  };

  const handleSaveUsername = async () => {
    const username = usernameDraft.trim();
    if (!profileId) {
      closeAndSnooze();
      return;
    }
    if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
      toast.error(`Username must be between ${USERNAME_MIN} and ${USERNAME_MAX} characters`);
      return;
    }
    // No change — nothing to save.
    if (username === profile?.username) {
      closeAndSnooze();
      return;
    }
    setSavingUsername(true);
    try {
      const updated = await updateProfile.mutateAsync({ id: profileId, data: { username } });
      queryClient.setQueryData(getGetProfileQueryKey(profileId), updated);
      closeAndSnooze();
    } catch {
      toast.error("Could not save username. Please try again.");
    } finally {
      setSavingUsername(false);
    }
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await startGoogleSignIn();
    } catch {
      setSigningIn(false);
    }
  };

  const busy = signingIn || savingUsername;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        if (!o) closeAndSnooze();
        setOpen(o);
      }}
    >
      <DialogContent className="max-w-sm">
        {step === "signin" ? (
          <>
            <DialogHeader>
              <DialogTitle>Welcome back</DialogTitle>
              <DialogDescription>
                You've signed in with Google on this device before, but you're not
                signed in right now. Sign in to sync your progress and stats across
                devices, or continue as a guest.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleContinueWithout}
                disabled={signingIn}
              >
                Continue without signing in
              </Button>
              <Button
                className="flex-1"
                onClick={handleSignIn}
                disabled={signingIn}
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Sign in"
                )}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>You're playing as a guest</DialogTitle>
              <DialogDescription>
                Your progress is saved on this device under the username below.
                You can change it now, or keep it and continue.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSaveUsername();
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label htmlFor="guest-username" className="text-sm font-medium">
                  Username
                </label>
                <Input
                  id="guest-username"
                  value={usernameDraft}
                  onChange={(e) => setUsernameDraft(e.target.value)}
                  maxLength={USERNAME_MAX}
                  autoFocus
                  disabled={savingUsername}
                />
              </div>
              <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={closeAndSnooze}
                  disabled={savingUsername}
                >
                  Continue
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={savingUsername}
                >
                  {savingUsername ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Save & continue"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
