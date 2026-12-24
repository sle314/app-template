"use client";

import { useTranslations } from "next-intl";
import type { AccountProblem } from "@/account/sign-in-error-notice.helpers";
import {
  DismissNoticeButton,
  NoticeRegion,
  NoticeText,
  SignInNotice,
} from "@/account/sign-in-error-notice.style";
import { useSignInErrorNotice } from "@/account/use-sign-in-error-notice";

/** Says a sign-in failed or was cancelled (Better Auth sent the browser back marked), or that
 * signing in couldn't start or signing out didn't go through. */
export function SignInErrorNotice({
  problem,
  onDismissed,
}: {
  problem: AccountProblem | null;
  onDismissed: () => void;
}) {
  const t = useTranslations("account");
  const { notice, shown, dismiss } = useSignInErrorNotice(problem, onDismissed);
  return (
    <NoticeRegion shown={shown}>
      {notice ? (
        <SignInNotice>
          <NoticeText>{t(notice)}</NoticeText>
          <DismissNoticeButton label={t("dismiss")} onClick={dismiss} />
        </SignInNotice>
      ) : null}
    </NoticeRegion>
  );
}
