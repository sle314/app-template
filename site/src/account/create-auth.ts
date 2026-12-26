import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { createAuthMiddleware, formCsrfMiddleware } from "better-auth/api";
import type { GoogleOptions } from "better-auth/social-providers";
import { AUTH_BASE_PATH, SESSION_PATH } from "@/account/auth-paths";
import { SIGN_IN_FAILED } from "@/account/sign-in-error-notice.helpers";
import type { SignInSettings } from "@/account/sign-in-settings";
import { SIGNED_IN_HINT } from "@/account/signed-in-hint";

const SESSION_SECONDS = 30 * 24 * 60 * 60;
/** All a Google sign-in needs. The rest (updating or deleting the user, accounts, other
 * sessions) is left out, chiefly so no visitor can set their own `owner`. */
const SERVED = new Set(["/sign-in/social", SESSION_PATH, "/sign-out", "/ok", "/error"]);
const CALLBACK = "/callback/";
/** Where a failure Better Auth can't send back to the page lands; the marker shows the notice. */
const SIGN_IN_FAILED_URL = `/?${SIGN_IN_FAILED}=1`;

/** The id the app keys a visitor by: stable across sign-ins, unlike Better Auth's own user id,
 * which is new at every sign-in with no database. */
export const ownerOf = (googleSub: string): string => `google:${googleSub}`;

/** Sign-in with Google and no database: the session is an encrypted cookie, and the only
 * thing kept of the visitor is `owner`, their Google id. */
export function createAuth(settings: SignInSettings, google: Partial<GoogleOptions> = {}) {
  return betterAuth({
    secret: settings.secret,
    basePath: AUTH_BASE_PATH,
    baseURL: settings.baseURL,
    // With no database Better Auth would re-issue the cookies, good for another 30 days, on a
    // read in a session's last 6 days; off, a session ends 30 days after sign-in, as /privacy says.
    session: { expiresIn: SESSION_SECONDS, cookieCache: { refreshCache: false } },
    // Google's tokens aren't needed once the visitor is known.
    account: { storeAccountCookie: false },
    // Settable from the Google profile only: `answer` serves no endpoint that takes user fields.
    user: { additionalFields: { owner: { type: "string", required: true } } },
    telemetry: { enabled: false },
    advanced: {
      // Better Auth turns its Origin and CSRF checks off under NODE_ENV=test; tests keep them on.
      disableOriginCheck: false,
      // Vercel sets these to the visitor's address; Better Auth's sign-in rate limit keys on it.
      ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] },
    },
    onAPIError: { errorURL: SIGN_IN_FAILED_URL },
    socialProviders: {
      google: {
        clientId: settings.googleId,
        clientSecret: settings.googleSecret,
        // Google's consent screen then asks for sign-in alone: no email, name or picture.
        disableDefaultScope: true,
        scope: ["openid"],
        includeGrantedScopes: false,
        // A posted ID token skips the OAuth state, so one Google issued for this client
        // anywhere would sign its holder in; only the redirect flow is used.
        disableIdTokenSignIn: true,
        mapProfileToUser: (profile) => ({
          owner: ownerOf(profile.sub),
          // Better Auth requires an email; this one keeps a real one out of the cookie.
          email: `${randomUUID()}@user.invalid`,
          name: "",
          image: undefined,
        }),
        ...google,
      },
    },
    // Better Auth puts the visitor's IP address and browser in the session, so in the cookie.
    databaseHooks: {
      session: {
        create: {
          before: async (session) => ({ data: { ...session, ipAddress: "", userAgent: "" } }),
        },
      },
    },
    hooks: {
      // Better Auth checks Origin only with cookies; this refuses a cookieless cross-site sign-in.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-in/social") await formCsrfMiddleware(ctx);
      }),
      after: createAuthMiddleware(async (ctx) => {
        const secure = ctx.context.authCookies.sessionToken.attributes.secure;
        const hint = { path: "/", sameSite: "lax", secure } as const;
        const newSession = ctx.context.newSession;
        if (newSession) {
          ctx.setCookie(SIGNED_IN_HINT, "1", { ...hint, expires: newSession.session.expiresAt });
          // With no database Better Auth keeps users, accounts and sessions in memory for good;
          // the cookie is all a session needs.
          await ctx.context.internalAdapter.deleteUser(newSession.user.id);
          return;
        }
        const ended = ctx.path === SESSION_PATH && ctx.context.returned === null;
        if (ctx.path === "/sign-out" || ended) {
          ctx.setCookie(SIGNED_IN_HINT, "", { ...hint, maxAge: 0 });
        }
      }),
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

/** `/get-session` options the site never sends. With `disableCookieCache` the session is looked
 * up in the empty database and its cookie deleted, so a link on any site could sign a visitor
 * out. */
const REFUSED_SESSION_OPTIONS = ["disableCookieCache", "disableRefresh"];

/** Answers a request to the sign-in routes, or 404 for one sign-in doesn't need. */
export function answer(auth: Auth, request: Request): Promise<Response> | Response {
  const url = new URL(request.url);
  const path = url.pathname.slice(AUTH_BASE_PATH.length);
  if (!SERVED.has(path) && !path.startsWith(CALLBACK)) {
    return new Response(null, { status: 404 });
  }
  if (path === SESSION_PATH && REFUSED_SESSION_OPTIONS.some((name) => url.searchParams.has(name))) {
    return new Response(null, { status: 400 });
  }
  return auth.handler(request);
}
