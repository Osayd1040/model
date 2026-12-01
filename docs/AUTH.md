# Account provider decision — 2026-12-01

Clerk remains conditional. No instance, keys, DNS domain or provider email settings were available in this session. We did not create five real Clerk accounts, send email, test SMTP, or claim production readiness. The historical authentication/SMTP failure cannot be diagnosed from the old client error text alone; provider logs are needed.

## Production gate

1. Confirm an owned hostname with DNS control. An automatic Easypanel hostname is not evidence of DNS ownership. Clerk documents Frontend API and mail-domain DNS records, certificate issuance, production keys and separately configured OAuth credentials.
2. Create/configure the production instance. Development users do not automatically copy over. Use `pk_live_*` only for the frontend; `sk_live_*` and optional PEM verification key only on Worker.
3. Confirm DNS records and TLS issuance in Clerk dashboard; restrict allowed subdomains and `authorizedParties` to the actual frontend origin.
4. Enable email+password, require verified email, keep brute-force protections, use password managers and paste. Password sign-in normally avoids verification email on every login, but provider risk checks may request verification. No SMS. Social login needs its own production credentials.
5. Inspect actual sending configuration: Clerk-managed sending and verified domain versus an explicitly configured alternative. No external SMTP transport is implemented by this app. Record deliverability, sender and verification/reset limits from the instance rather than assuming unlimited email.
6. Keep the free plan unless the owner approves any billing change. If DNS cannot be provided, keep account launch blocked. A provider with a hosted tenant auth domain (for example Auth0) is an evaluation candidate, requiring fresh limits/email/custom-domain verification; it is not already substituted or approved.

## Verified documented limits

Clerk Hobby currently advertises 50,000 monthly retained users per app; this is distinct from request and mail limits. Official system limits currently list create sign-in/sign-up as 5 requests/10 seconds per IP, sign-in factor attempts and signup verification as 3/10 seconds. Backend general limits are 100/10 seconds development and 1000/10 seconds production. These are not promises of unbounded usage; confirm endpoint-specific limits and account protection settings before launch.

## UI and retry behavior

Use official localized SignIn/SignUp components for password, verification, reset and explicit resend flows. We do not implement password/session storage or custom email loops. The prebuilt component's countdown, double-submit protection, errors and 429 behavior must still be verified with the configured instance. Account UI is route-loaded; public discovery does not mount ClerkProvider or wait for it.

Application API requests parse HTTP 429/Retry-After, display Arabic wait instructions, and dashboard mutations have a countdown, a synchronous in-flight guard and no automatic retries. Account creation and talent-profile creation are separate; a user whose profile save failed remains signed in and can retry the profile step.

## Required provider acceptance matrix

Use official Clerk test emails/testing tokens in an isolated development instance, five independent subjects A–E. Exercise signup/verification, wrong/expired code, explicit resend countdown, password login, reset, provider 429, network/email failure and expired session. Then execute A→logout→B→logout→C, refresh and navigation, then D/E, checking that no previous profile, contacts, role or unsaved form survives. Repeat production smoke tests with owner-controlled approved addresses and real delivery. Do not load-test Clerk. None of these provider acceptance tests is marked completed by the mocked local API suite.

Sources: [Production requirements](https://clerk.com/docs/guides/development/deployment/production), [rate limits](https://clerk.com/docs/guides/how-clerk-works/system-limits), [pricing](https://clerk.com/pricing), [official testing](https://clerk.com/docs/guides/development/testing/overview), [React SDK](https://clerk.com/docs/react/getting-started/quickstart).
