import { createAuthClient } from "better-auth/react";

// One session store keeps the header and account screens in sync after login/logout.
export const authClient = createAuthClient();
