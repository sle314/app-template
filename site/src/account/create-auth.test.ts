import { afterEach, describe, expect, it, vi } from "vitest";
import { answer, createAuth, ownerOf } from "@/account/create-auth";
import { SIGNED_IN_HINT } from "@/account/signed-in-hint";

const SETTINGS = {
  secret: "a-test-secret-long-enough-for-better-auth-0123456789",
  googleId: "test-client",
  googleSecret: "test-client-secret",
  baseURL: "http://localhost:3000",
};
/** Trusts a posted ID token instead of asking Google, so a test can sign in without it. */
const TRUSTING = { verifyIdToken: async () => true, disableIdTokenSignIn: false };
const DAY = 24 * 60 * 60 * 1000;

/** An unsigned ID token as Google would send one. */
function idToken(claims: object): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "RS256" })}.${part(claims)}.signature`;
}

function cookiesOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

const hintIn = (response: Response) =>
  response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${SIGNED_IN_HINT}=`));

async function signIn(auth: ReturnType<typeof createAuth>, sub: string): Promise<Response> {
  const claims = { sub, email: `${sub}@example.test`, name: "Someone", picture: "https://x/p" };
  return auth.api.signInSocial({
    body: { provider: "google", idToken: { token: idToken(claims) } },
    headers: new Headers({ "user-agent": "Test Browser", "x-forwarded-for": "203.0.113.9" }),
    asResponse: true,
  });
}

const request = (auth: ReturnType<typeof createAuth>, path: string, init: RequestInit = {}) =>
  answer(auth, new Request(`${SETTINGS.baseURL}/api/auth${path}`, init));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("signing in with Google, with no database", () => {
  const auth = createAuth(SETTINGS, TRUSTING);
  const ownerFor = async (cookie: string) =>
    (await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user.owner;

  it("knows the visitor by their Google id alone, the same at every sign-in", async () => {
    const first = cookiesOf(await signIn(auth, "google-1"));
    const again = cookiesOf(await signIn(createAuth(SETTINGS, TRUSTING), "google-1"));
    const other = cookiesOf(await signIn(auth, "google-2"));
    expect(await ownerFor(first)).toBe(ownerOf("google-1"));
    expect(await ownerFor(again)).toBe(ownerOf("google-1"));
    expect(await ownerFor(other)).toBe(ownerOf("google-2"));
  });

  it("keeps nothing of a sign-in in the server's memory, the cookie still signing in", async () => {
    const fresh = createAuth(SETTINGS, TRUSTING);
    const cookie = cookiesOf(await signIn(fresh, "google-6"));
    const context = await fresh.$context;
    for (const model of ["user", "account", "session"]) {
      expect(await context.adapter.count({ model })).toBe(0);
    }
    const session = await fresh.api.getSession({ headers: new Headers({ cookie }) });
    expect(session?.user.owner).toBe(ownerOf("google-6"));
  });

  it("keeps no email, name, picture, IP address or browser", async () => {
    const response = await signIn(auth, "google-3");
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: cookiesOf(response) }),
    });
    expect(session?.user.email).toMatch(/@user\.invalid$/);
    expect(session?.user.email).not.toContain("google-3");
    expect(session?.user.name).toBe("");
    expect(session?.user.image ?? null).toBeNull();
    expect([session?.session.ipAddress, session?.session.userAgent]).toEqual(["", ""]);
  });

  it("sets the hint the page reads, ending when the session does", async () => {
    const response = await signIn(auth, "google-7");
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: cookiesOf(response) }),
    });
    const hint = hintIn(response) ?? "";
    expect(hint).toMatch(new RegExp(`^${SIGNED_IN_HINT}=1;`));
    expect(hint).not.toMatch(/HttpOnly/i);
    const sessionCookie = response.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith("better-auth.session_token="));
    expect(sessionCookie).toMatch(/HttpOnly/i);
    const expires = Date.parse(/Expires=([^;]+)/.exec(hint)?.[1] ?? "");
    const sessionEnds = new Date(session?.session.expiresAt ?? 0).getTime();
    expect(Math.abs(expires - sessionEnds)).toBeLessThan(1000);
  });

  it("re-issues no cookie late in a session, which still ends 30 days after sign-in", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const cookie = cookiesOf(await signIn(auth, "google-11"));
      vi.setSystemTime(Date.now() + 25 * DAY);
      const late = await request(auth, "/get-session", { headers: { cookie } });
      expect((await late.json()).user.owner).toBe(ownerOf("google-11"));
      expect(late.headers.getSetCookie()).toEqual([]);
      vi.setSystemTime(Date.now() + 6 * DAY);
      const ended = await request(auth, "/get-session", { headers: { cookie } });
      expect(await ended.json()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("names and marks its cookies secure on an https site", async () => {
    const secure = createAuth({ ...SETTINGS, baseURL: "https://example.test" }, TRUSTING);
    const cookies = (await signIn(secure, "google-12")).headers.getSetCookie();
    expect(cookies.some((cookie) => cookie.startsWith("__Secure-better-auth.session_token="))).toBe(
      true,
    );
    expect(cookies.find((cookie) => cookie.startsWith(`${SIGNED_IN_HINT}=`))).toMatch(/; Secure/i);
  });

  it("has no session for a cookie it didn't make", async () => {
    const other = createAuth(
      { ...SETTINGS, secret: "another-secret-long-enough-0123456789ab" },
      TRUSTING,
    );
    const cookie = cookiesOf(await signIn(other, "google-1"));
    expect(await auth.api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
  });

  it("serves only the routes a Google sign-in needs, so no one can set their own owner", async () => {
    const cookie = cookiesOf(await signIn(auth, "google-4"));
    for (const path of ["/update-user", "/delete-user", "/list-accounts", "/sign-up/email"]) {
      const response = await request(auth, path, {
        method: "POST",
        headers: { cookie, "content-type": "application/json", origin: SETTINGS.baseURL },
        body: JSON.stringify({ owner: "google:someone-else" }),
      });
      expect(response.status).toBe(404);
    }
    const session = await request(auth, "/get-session", { headers: { cookie } });
    expect((await session.json()).user.owner).toBe(ownerOf("google-4"));
  });

  it("refuses the session options that would let another site sign a visitor out", async () => {
    const cookie = cookiesOf(await signIn(auth, "google-10"));
    for (const query of ["disableCookieCache=true", "disableRefresh=true"]) {
      const response = await request(auth, `/get-session?${query}`, { headers: { cookie } });
      expect(response.status).toBe(400);
      expect(response.headers.getSetCookie()).toEqual([]);
    }
    const session = await request(auth, "/get-session", { headers: { cookie } });
    expect((await session.json()).user.owner).toBe(ownerOf("google-10"));
  });

  it("clears the hint on signing out", async () => {
    const cookie = cookiesOf(await signIn(auth, "google-5"));
    const response = await request(auth, "/sign-out", {
      method: "POST",
      headers: { cookie, origin: SETTINGS.baseURL },
    });
    expect(response.status).toBe(200);
    expect(hintIn(response)).toMatch(/Max-Age=0/);
  });

  it("clears a hint left without a session when the page asks", async () => {
    const response = await request(auth, "/get-session", {
      headers: { cookie: `${SIGNED_IN_HINT}=1` },
    });
    expect(await response.json()).toBeNull();
    expect(hintIn(response)).toMatch(/Max-Age=0/);
  });

  it("refuses a posted ID token unless it is turned back on", async () => {
    const strict = createAuth(SETTINGS, { verifyIdToken: async () => true });
    await expect(signIn(strict, "google-9")).resolves.toHaveProperty("status", 404);
  });
});

describe("the redirect through Google", () => {
  const auth = createAuth(SETTINGS);

  /** Starts a sign-in the way the page does, with an `owner` smuggled into the body. */
  async function start() {
    const response = await request(auth, "/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json", origin: SETTINGS.baseURL },
      body: JSON.stringify({
        provider: "google",
        callbackURL: "/",
        owner: "google:someone-else",
        additionalData: { owner: "google:someone-else" },
      }),
    });
    expect(response.status).toBe(200);
    return { url: new URL((await response.json()).url), cookie: cookiesOf(response) };
  }

  it("asks Google for sign-in alone", async () => {
    const { url } = await start();
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("scope")).toBe("openid");
    expect(url.searchParams.has("include_granted_scopes")).toBe(false);
    expect(url.searchParams.get("redirect_uri")).toBe(
      `${SETTINGS.baseURL}/api/auth/callback/google`,
    );
  });

  it("signs in from an ID token with nothing but the Google id, and nothing smuggled in", async () => {
    // Google's token endpoint, answering the code with an ID token that has no email.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          access_token: "access",
          token_type: "Bearer",
          expires_in: 3600,
          id_token: idToken({ sub: "google-10" }),
        }),
      ),
    );
    const { url, cookie } = await start();
    const state = url.searchParams.get("state") ?? "";
    const callback = await request(
      auth,
      `/callback/google?code=code&state=${encodeURIComponent(state)}`,
      { headers: { cookie } },
    );
    expect(callback.status).toBe(302);
    expect(callback.headers.get("location")).toBe("/");
    expect(cookiesOf(callback)).not.toMatch(/(^|; )(__Secure-)?better-auth\.account_data/);
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: cookiesOf(callback) }),
    });
    expect(session?.user.owner).toBe(ownerOf("google-10"));
  });

  it("refuses, setting no cookie, a sign-in started by another site or sending the visitor to one", async () => {
    const begin = (body: object, headers: Record<string, string>) =>
      request(auth, "/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify({ provider: "google", ...body }),
      });
    const refused = [
      begin({ callbackURL: "/" }, { origin: "https://evil.example" }),
      begin({ callbackURL: "/" }, { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate" }),
      begin({ callbackURL: "//evil.example/" }, { origin: SETTINGS.baseURL }),
    ];
    for (const response of await Promise.all(refused)) {
      expect(response.status).toBe(403);
      expect(response.headers.getSetCookie()).toEqual([]);
    }
  });
});
