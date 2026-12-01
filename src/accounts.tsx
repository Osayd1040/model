import { ClerkProvider, SignIn, SignUp, useAuth, useClerk } from "@clerk/react";
import { arSA } from "@clerk/localizations";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useLocation } from "react-router";
import { request } from "./api";
import { useActiveTheme } from "./theme";
const Dashboard = lazy(() => import("./dashboard"));
const Admin = lazy(() => import("./admin"));
type Area = "dashboard" | "admin" | "account";
export default function Accounts({ area = "account" }: { area?: Area }) {
  const theme = useActiveTheme();
  const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
  if (!key)
    return (
      <section className="account-box">
        <h1>الحسابات قيد التجهيز</h1>
        <p>
          لم تُربط خدمة الحسابات بعد. يمكنك تصفح الدليل العام، وسيُتاح التسجيل بعد
          اكتمال الإعداد.
        </p>
        <Link className="text-link" to="/explore">
          استكشف المواهب
        </Link>
      </section>
    );
  return (
    <ClerkProvider
      publishableKey={key}
      localization={arSA}
      appearance={{
        variables: {
          colorPrimary: theme === "dark" ? "#a4b4ff" : "#4054cc",
          colorBackground: theme === "dark" ? "#1b2435" : "#ffffff",
          colorForeground: theme === "dark" ? "#edf1fa" : "#20263d",
          colorInput: theme === "dark" ? "#222e43" : "#ffffff",
          colorInputForeground: theme === "dark" ? "#edf1fa" : "#20263d",
          colorMutedForeground: theme === "dark" ? "#b7c1d5" : "#626b80",
          fontFamily: "Tajawal, sans-serif",
          borderRadius: "12px",
        },
      }}
      signInUrl="/account"
      signUpUrl="/account/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      <SessionGate area={area} />
    </ClerkProvider>
  );
}
function SessionGate({ area }: { area: Area }) {
  const { isLoaded, isSignedIn, userId, sessionId } = useAuth();
  const location = useLocation();
  if (!isLoaded)
    return (
      <div className="notice" role="status">
        جارٍ التحقق من الجلسة…
      </div>
    );
  if (!isSignedIn)
    return (
      <section className="account-box">
        <h1>
          {location.pathname.includes("sign-up")
            ? "إنشاء حساب"
            : "تسجيل الدخول"}
        </h1>
        <p className="muted">
          حسابك مستقل عن ملف الموهبة؛ يمكنك استكمال الملف لاحقًا.
        </p>
        {location.pathname.includes("sign-up") ? (
          <SignUp routing="path" path="/account/sign-up" />
        ) : (
          <SignIn routing="hash" />
        )}
      </section>
    );
  return <PrivateSession key={`${userId}:${sessionId}`} area={area} />;
}
function PrivateSession({ area }: { area: Area }) {
  const client = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
            staleTime: 0,
            gcTime: 0,
          },
          mutations: { retry: false },
        },
      }),
    [],
  );
  const { signOut } = useClerk();
  const auth = useAuth();
  const [leaving, setLeaving] = useState(false),
    [error, setError] = useState("");
  const busy = useRef(false),
    requests = useRef(new AbortController());
  useEffect(() => {
    requests.current = new AbortController();
    return () => {
      requests.current.abort();
      void client.cancelQueries();
      client.clear();
    };
  }, [client]);
  async function logout() {
    if (busy.current) return;
    busy.current = true;
    setLeaving(true);
    setError("");
    requests.current.abort();
    await client.cancelQueries();
    client.clear();
    try {
      await signOut({ redirectUrl: "/account" });
    } catch {
      requests.current = new AbortController();
      setError("تعذر تسجيل الخروج. أعد المحاولة.");
      setLeaving(false);
    } finally {
      busy.current = false;
    }
  }
  const call = useCallback(
    async <T,>(path: string, options?: RequestInit) => {
      const signal = options?.signal
        ? AbortSignal.any([options.signal, requests.current.signal])
        : requests.current.signal;
      const token = await auth.getToken();
      signal.throwIfAborted();
      return request<T>(path, { ...options, signal }, token);
    },
    [auth.getToken],
  );
  return (
    <QueryClientProvider client={client}>
      <section className="workspace">
        <div className="workspace-nav">
          <Link to="/dashboard">ملف موهبتي</Link>
          <Link to="/admin">الإدارة</Link>
          <button disabled={leaving} onClick={logout}>
            {leaving ? "جارٍ الخروج…" : "تسجيل خروج كامل"}
          </button>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!leaving && (
          <Suspense fallback={<p role="status">جارٍ التحميل…</p>}>
            {area === "admin" ? (
              <Admin call={call} />
            ) : (
              <Dashboard call={call} />
            )}
          </Suspense>
        )}
      </section>
    </QueryClientProvider>
  );
}
export type PrivateCall = <T>(
  path: string,
  options?: RequestInit,
) => Promise<T>;
