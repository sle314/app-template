import account from "../../messages/en/account.json" with { type: "json" };
import error from "../../messages/en/error.json" with { type: "json" };
import rest from "../../messages/en.json" with { type: "json" };

/**
 * Every interface text. The `error` namespace has its own file so the root error page, which
 * loads on every page, can import it without sending every other namespace to the browser;
 * sign-in's namespaces have theirs so removing sign-in deletes them with one file.
 */
export const messages = { ...rest, ...account, error };

export type Messages = typeof messages;
