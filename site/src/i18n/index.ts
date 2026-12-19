import type messages from "../../messages/en.json";

export const locale = "en";

type Messages = typeof messages;

/** The namespaces `"use client"` components read: only these are sent to the browser. */
export const CLIENT_NAMESPACES = [
  "error",
  "home",
  "theme",
] as const satisfies readonly (keyof Messages)[];

type ClientNamespace = (typeof CLIENT_NAMESPACES)[number];

export function clientMessages(all: Messages): Pick<Messages, ClientNamespace> {
  // Object.fromEntries can't keep each key paired with its own type.
  return Object.fromEntries(
    CLIENT_NAMESPACES.map((namespace) => [namespace, all[namespace]]),
  ) as Pick<Messages, ClientNamespace>;
}
