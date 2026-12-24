"use client";

import { useTranslations } from "next-intl";
import { AccountButton, AccountRow } from "@/account/account-menu.style";
import { SignInErrorNotice } from "@/account/sign-in-error-notice";
import { useAccountMenu } from "@/account/use-account-menu";

/** "Sign in with Google" or "Sign out", from the hint cookie, and a notice when signing in or
 * out didn't work. */
export function AccountMenu() {
  const t = useTranslations("account");
  const { pending, signedIn, busy, buttonRef, problem, dismissProblem, signIn, signOut } =
    useAccountMenu();
  return (
    <AccountRow>
      <SignInErrorNotice problem={problem} onDismissed={dismissProblem} />
      {signedIn ? (
        <AccountButton ref={buttonRef} onClick={signOut} disabled={busy}>
          {t("signOut")}
        </AccountButton>
      ) : (
        <AccountButton ref={buttonRef} onClick={signIn} disabled={busy} pending={pending}>
          {t("signIn")}
        </AccountButton>
      )}
    </AccountRow>
  );
}
