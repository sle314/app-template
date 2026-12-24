import { afterEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/account/actions";
import { SIGNED_OUT } from "@/account/owner-action";
import { currentOwner } from "@/account/session";

vi.mock("@/account/session", () => ({ currentOwner: vi.fn() }));

const ownerMock = vi.mocked(currentOwner);

afterEach(() => {
  ownerMock.mockReset();
});

describe("account actions", () => {
  it("answer signed out for every export, as anyone can call them", async () => {
    ownerMock.mockResolvedValue(null);
    for (const action of Object.values(actions)) {
      expect(await action()).toBe(SIGNED_OUT);
    }
  });

  it("confirm a signed-in owner", async () => {
    ownerMock.mockResolvedValue("google:1");
    expect(await actions.confirmSignedIn()).toEqual({ signedIn: true });
  });
});
