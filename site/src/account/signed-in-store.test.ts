import { describe, expect, it, vi } from "vitest";
import { createSignedInStore } from "@/account/signed-in-store";

describe("createSignedInStore", () => {
  it("starts unknown, on the server too, and follows what it is told", () => {
    const store = createSignedInStore();
    expect(store.getSnapshot()).toBe("unknown");
    expect(store.getServerSnapshot()).toBe("unknown");
    store.publish(true);
    expect(store.getSnapshot()).toBe("signedIn");
    store.publish(false);
    expect(store.getSnapshot()).toBe("signedOut");
  });

  it("tells listeners of each change, only of changes, and stops when asked", () => {
    const store = createSignedInStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.publish(true);
    store.publish(true);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.publish(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
