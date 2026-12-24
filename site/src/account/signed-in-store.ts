/** Whether the visitor is signed in, as far as this page knows: `unknown` until the page has
 * read the hint. */
export type SignedIn = "unknown" | "signedIn" | "signedOut";

export interface SignedInStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => SignedIn;
  getServerSnapshot: () => SignedIn;
  /** What the hint cookie or the session check says. */
  publish: (signedIn: boolean) => void;
}

export function createSignedInStore(): SignedInStore {
  const listeners = new Set<() => void>();
  let state: SignedIn = "unknown";
  return {
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    getSnapshot: () => state,
    getServerSnapshot: () => "unknown",
    publish(signedIn) {
      const next = signedIn ? "signedIn" : "signedOut";
      if (next === state) return;
      state = next;
      for (const listener of listeners) listener();
    },
  };
}

export const signedInStore = createSignedInStore();
