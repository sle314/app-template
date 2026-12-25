import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { signInUrls, throwIfRefused } from "@/account/account-menu.helpers";
import { checkSession } from "@/account/session-check";
import type { AccountProblem } from "@/account/sign-in-error-notice.helpers";
import { hasSignedInHint } from "@/account/signed-in-hint";
import { signedInStore } from "@/account/signed-in-store";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Loaded on press, so pages carry no sign-in client for a button most never press.
const loadAuthClient = async () => (await import("@/account/auth-client")).authClient;

export function useAccountMenu() {
  const state = useSyncExternalStore(
    signedInStore.subscribe,
    signedInStore.getSnapshot,
    signedInStore.getServerSnapshot,
  );
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AccountProblem | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const hinted = hasSignedInHint(document.cookie);
    signedInStore.publish(hinted);
    void checkSession(hinted);
  }, []);

  useEffect(() => {
    // Back from Google can restore this page as it was left, mid-sign-in, button disabled.
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const fail = (next: AccountProblem, event: string, error: unknown) => {
    setBusy(false);
    setProblem(next);
    console.warn(event, { error: message(error) });
  };

  return {
    // Until the page has read the hint, the button keeps its place but shows neither choice.
    pending: state === "unknown",
    signedIn: state === "signedIn",
    busy,
    buttonRef,
    problem,
    // The dismissed notice held focus; the person carries on at the button beside it.
    dismissProblem: () => {
      setProblem(null);
      buttonRef.current?.focus();
    },
    signIn: async () => {
      setBusy(true);
      setProblem(null);
      try {
        const authClient = await loadAuthClient();
        // Off to Google; the client navigates there itself.
        throwIfRefused(
          await authClient.signIn.social({
            provider: "google",
            ...signInUrls(window.location.href),
          }),
        );
      } catch (error) {
        fail("signInStartFailed", "sign_in_start_failed", error);
      }
    },
    signOut: async () => {
      setBusy(true);
      setProblem(null);
      try {
        const authClient = await loadAuthClient();
        throwIfRefused(await authClient.signOut());
        // Start the page afresh, so nothing shown for the session stays on screen.
        window.location.reload();
      } catch (error) {
        fail("signOutFailed", "sign_out_failed", error);
      }
    },
  };
}
