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
const listeners = { addEventListener: () => {}, removeEventListener: () => {} };

// A fresh module per load, like a new page: the page-only choice is module state.
async function loadTheme(storage: object, { systemDark = false } = {}): Promise<ThemeModule> {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("matchMedia", () => ({ matches: systemDark, ...listeners }));
  vi.stubGlobal("document", { documentElement: { classList: { toggle: toggleDark } } });
  vi.stubGlobal("window", { dispatchEvent: () => true, ...listeners });
  return import("@/layout/theme");
}

beforeEach(() => {
  vi.unstubAllGlobals();
  toggleDark.mockClear();
});

describe("theme", () => {
  it("saves a choice and reads it back on the next page", async () => {
    const storage = fakeStorage({}, { writable: true });
    (await loadTheme(storage)).applyTheme("dark");
    expect((await loadTheme(storage)).chosenTheme()).toBe("dark");
  });

  it("forgets the saved choice when set back to system", async () => {
    const storage = fakeStorage({ theme: "dark" }, { writable: true });
    (await loadTheme(storage)).applyTheme("system");
    expect(storage.items.has("theme")).toBe(false);
  });

  it("keeps a choice storage refused to save over the one it still holds", async () => {
    const theme = await loadTheme(fakeStorage({ theme: "light" }, { writable: false }));
    theme.applyTheme("dark");
    expect(theme.chosenTheme()).toBe("dark");
    expect(toggleDark).toHaveBeenLastCalledWith("dark", true);
  });

  it("falls back to the system theme when storage can't be read", async () => {
    const theme = await loadTheme({ getItem: refused });
    expect(theme.chosenTheme()).toBe("system");
  });

  it("paints the chosen theme as soon as something subscribes", async () => {
    const theme = await loadTheme(fakeStorage({ theme: "dark" }, { writable: true }));
    const unsubscribe = theme.subscribeToTheme(() => {});
    expect(toggleDark).toHaveBeenLastCalledWith("dark", true);
    unsubscribe();
  });
});

const headScriptCases: [saved: Record<string, string>, systemDark: boolean, dark: boolean][] = [
  [{ theme: "dark" }, false, true],
  [{ theme: "light" }, true, false],
  [{}, true, true],
  [{}, false, false],
];

// The head script repeats the module's logic as a string, so a drift between them would flash.
describe("head script", () => {
  it.each(headScriptCases)(
    "paints saved %j with a dark system %s as the app does (dark: %s)",
    async (saved, systemDark, dark) => {
      const theme = await loadTheme(fakeStorage(saved, { writable: true }), { systemDark });
      new Function(theme.themeScript)();
      theme.paintChosenTheme();
      expect(toggleDark.mock.calls).toEqual([
        ["dark", dark],
        ["dark", dark],
      ]);
    },
  );
});
