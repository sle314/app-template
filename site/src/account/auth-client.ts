import { createAuthClient } from "better-auth/client";
import { AUTH_BASE_PATH } from "@/account/auth-paths";

export const authClient = createAuthClient({ basePath: AUTH_BASE_PATH });
