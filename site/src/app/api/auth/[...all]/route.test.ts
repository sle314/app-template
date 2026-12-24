import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the sign-in route", () => {
  it("answers 404 to everything while sign-in is off", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    const url = "http://localhost:3000/api/auth";
    expect((await GET(new Request(`${url}/get-session`))).status).toBe(404);
    expect((await POST(new Request(`${url}/sign-in/social`, { method: "POST" }))).status).toBe(404);
  });
});
