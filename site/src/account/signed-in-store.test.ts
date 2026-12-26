import { describe, expect, it, vi } from "vitest";
import { createSignedInStore } from "@/account/signed-in-store";

describe("createSignedInStore", () => {
  it("starts unknown, on the server too, and tells listeners of each change until they stop", () => {
    const store = createSignedInStore();
    expect(store.getSnapshot()).toBe("unknown");
    expect(store.getServerSnapshot()).toBe("unknown");
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.publish(true);
    store.publish(true);
    expect(store.getSnapshot()).toBe("signedIn");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.publish(false);
    expect(store.getSnapshot()).toBe("signedOut");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
