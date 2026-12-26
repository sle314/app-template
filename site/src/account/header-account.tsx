import { AccountMenu } from "@/account/account-menu";
import { signInOn } from "@/account/sign-in-settings";

/** The header's sign-in button, left out while sign-in is off. Read while the header renders:
 * at build time for a prerendered page. */
export function HeaderAccount() {
  return signInOn() ? <AccountMenu /> : null;
}
