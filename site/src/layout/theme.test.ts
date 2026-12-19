import { beforeEach, describe, expect, it, vi } from "vitest";

type ThemeModule = typeof import("@/layout/theme");

const refused = () => {
  throw new DOMException("storage refused", "QuotaExceededError");
};

function fakeStorage(saved: Record<string, string>, { writable }: { writable: boolean }) {
  const items = new Map(Object.entries(saved));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: writable ? (key: string, value: string) => void items.set(key, value) : refused,
    removeItem: writable ? (key: string) => void items.delete(key) : refused,
  };
}

const toggleDark = vi.fn();

// A fresh module per test, since the page-only choice is module state.
async function loadTheme(storage: object): Promise<ThemeModule> {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("document", { documentElement: { classList: { toggle: toggleDark } } });
  vi.stubGlobal("window", { dispatchEvent: () => true });
  return import("@/layout/theme");
}

beforeEach(() => {
  vi.unstubAllGlobals();
  toggleDark.mockClear();
});

describe("theme", () => {
  it("saves a choice and reads it back", async () => {
    const storage = fakeStorage({}, { writable: true });
    const theme = await loadTheme(storage);
    theme.applyTheme("dark");
    expect(storage.items.get("theme")).toBe("dark");
    expect(theme.storedTheme()).toBe("dark");
  });

  it("keeps a choice storage refused to save over the one it still holds", async () => {
    const theme = await loadTheme(fakeStorage({ theme: "light" }, { writable: false }));
    theme.applyTheme("dark");
    expect(theme.storedTheme()).toBe("dark");
    expect(toggleDark).toHaveBeenLastCalledWith("dark", true);
  });

  it("falls back to the system theme when storage can't be read", async () => {
    const theme = await loadTheme({ getItem: refused });
    expect(theme.storedTheme()).toBe("system");
  });
});
