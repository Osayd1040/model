import { authClient } from "./auth-client";
import { type FormEvent } from "react";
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
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { request } from "./api";
import { useIdentity } from "./identity";
import "./workspace.css";
const Dashboard = lazy(() => import("./dashboard"));
const Admin = lazy(() => import("./admin"));
type Area = "home" | "dashboard" | "admin" | "account";
export default function Accounts({ area = "account" }: { area?: Area }) {
  const location = useLocation();
  const { data, isPending, error, refetch } = authClient.useSession();
  if (isPending)
    return (
      <p className="notice" role="status">
        جارٍ التحقق من الجلسة…
      </p>
    );
  if (error)
    return (
      <div className="notice" role="alert">
        <p>تعذر التحقق من الحساب.</p>
        <button onClick={() => refetch()}>إعادة المحاولة</button>
      </div>
    );
  if (!data) return <AccountForm key={location.pathname} />;
  return <PrivateSession key={data.session.id} area={area} />;
}
function AccountForm() {
  const location = useLocation();
  const navigate = useNavigate();
  const signup = location.pathname.includes("sign-up"),
    reset = location.pathname.includes("reset-password"),
    forgot = location.pathname.includes("forgot-password");
  const token = new URLSearchParams(location.search).get("token");
  const [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [seconds, setSeconds] = useState(0);
  const lock = useRef(false),
    retryAfter = useRef(0);
  const responseOptions = {
    onResponse: ({ response }: { response: Response }) => {
      const raw = response.headers.get("Retry-After");
      retryAfter.current = raw
        ? Math.max(
            1,
            Math.ceil(Number(raw) || (Date.parse(raw) - Date.now()) / 1000),
          )
        : 0;
    },
  };
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    retryAfter.current = 0;
    try {
      const result = reset
        ? await authClient.resetPassword(
            { newPassword: password, token: token ?? "" },
            responseOptions,
          )
        : forgot
          ? await authClient.requestPasswordReset(
              {
                email,
                redirectTo: window.location.origin + "/account/reset-password",
              },
              responseOptions,
            )
          : signup
            ? await authClient.signUp.email(
                { email, password, name, callbackURL: "/account" },
                responseOptions,
              )
            : await authClient.signIn.email(
                { email, password },
                responseOptions,
              );
      if (result.error) {
        setError(
          result.error.status === 429
            ? "طلبات كثيرة. انتظر انتهاء العد التنازلي ثم حاول مجددًا."
            : result.error.code === "EMAIL_NOT_VERIFIED"
              ? "أكد بريدك الإلكتروني أولًا، ويمكنك طلب رسالة جديدة أدناه."
              : result.error.status === 503
                ? "إرسال البريد غير متاح حاليًا. حاول لاحقًا."
                : reset
                  ? "الرابط غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا."
                  : "تعذر إكمال العملية. راجع البيانات ثم أعد المحاولة.",
        );
        if (result.error.status === 429) setSeconds(retryAfter.current || 60);
      } else {
        setPassword("");
        if (signup)
          setMessage(
            "تم استقبال الطلب. راجع بريدك لتأكيد حسابك قبل الدخول، بما في ذلك الرسائل غير المرغوبة.",
          );
        else if (forgot) {
          setMessage("إذا كان الحساب موجودًا فستصلك رسالة استعادة. راجع بريدك.");
          setSeconds(60);
        } else if (reset)
          setMessage("تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن.");
        else navigate("/", { replace: true });
      }
    } catch {
      setError("تعذر الاتصال. تحقق من الشبكة ثم حاول مجددًا.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function resend() {
    if (lock.current || seconds) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.sendVerificationEmail(
        { email, callbackURL: "/account" },
        responseOptions,
      );
      if (result.error)
        setError("تعذر إرسال الرسالة. حاول بعد انتهاء العد التنازلي.");
      else setMessage("إذا كان البريد ينتظر التأكيد، فستصلك رسالة جديدة.");
      setSeconds(result.error?.status === 429 ? retryAfter.current || 60 : 60);
    } catch {
      setError("تعذر الاتصال. أعد المحاولة.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="account-box">
      <h1>
        {reset
          ? "كلمة مرور جديدة"
          : forgot
            ? "استعادة كلمة المرور"
            : signup
              ? "إنشاء حساب مودل"
              : "تسجيل الدخول"}
      </h1>
      <p className="muted">
        {signup
          ? "أنشئ حسابك، أكد بريدك، ثم أكمل ملفك وصورك."
          : "ملفك وأعمالك في مكان واحد."}
      </p>
      {reset && !token && (
        <p role="alert" className="error">
          رابط الاستعادة مفقود أو غير صالح.{" "}
          <Link to="/account/forgot-password">اطلب رابط استعادة جديدًا</Link>
        </p>
      )}
      <form className="account-form" onSubmit={submit}>
        {signup && (
          <label>
            الاسم
            <input
              required
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        {!reset && (
          <label>
            البريد الإلكتروني
            <input
              required
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        )}
        {!forgot && (
          <label>
            كلمة المرور
            <input
              required
              minLength={12}
              maxLength={128}
              type="password"
              dir="ltr"
              autoComplete={
                signup || reset ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <small>12 حرفًا على الأقل.</small>
          </label>
        )}
        <button
          className="button"
          disabled={busy || seconds > 0 || (reset && !token)}
        >
          {busy
            ? "جارٍ التنفيذ…"
            : reset
              ? "حفظ كلمة المرور"
              : forgot
                ? "إرسال رابط الاستعادة"
                : signup
                  ? "إنشاء الحساب"
                  : "دخول"}
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {seconds > 0 && <p role="status">يمكنك المحاولة بعد {seconds} ثانية.</p>}
      {!forgot && !reset && (
        <button
          className="text-link"
          onClick={resend}
          disabled={busy || seconds > 0 || !email}
        >
          إعادة إرسال تأكيد البريد
        </button>
      )}
      <div className="account-links">
        <Link to={signup ? "/account" : "/account/sign-up"}>
          {signup ? "لدي حساب بالفعل" : "إنشاء حساب"}
        </Link>
        <Link to="/account/forgot-password">نسيت كلمة المرور</Link>
        <Link to="/explore">تصفح كزائر</Link>
      </div>
    </section>
  );
}
function PrivateSession({ area }: { area: Area }) {
  const identity = useIdentity();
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

  const [leaving, setLeaving] = useState(false),
    [error, setError] = useState("");
  const busy = useRef(false),
    lifecycle = useRef(0);
  useEffect(() => {
    const generation = ++lifecycle.current;
    return () => {
      // React StrictMode replays effects; only dispose a genuinely unmounted session.
      queueMicrotask(() => {
        if (lifecycle.current !== generation) return;
        void client.cancelQueries();
        client.clear();
      });
    };
  }, [client]);
  async function logout() {
    if (busy.current) return;
    busy.current = true;
    setLeaving(true);
    setError("");
    await client.cancelQueries();
    client.clear();
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Logout failed");
      window.location.assign("/account");
    } catch {
      setError("تعذر تسجيل الخروج. أعد المحاولة.");
      setLeaving(false);
    } finally {
      busy.current = false;
    }
  }
  const call = useCallback(async <T,>(path: string, options?: RequestInit) => {
    if (busy.current)
      throw new DOMException("Session is closing", "AbortError");
    return request<T>(path, options);
  }, []);
  if (identity.pending) return <p role="status">جارٍ فتح حسابك…</p>;
  if (identity.error)
    return (
      <div className="notice" role="alert">
        تعذر التحقق من صلاحيات الحساب.{" "}
        <button onClick={identity.refetch}>إعادة المحاولة</button>
      </div>
    );
  if (identity.admin && area !== "admin")
    return <Navigate replace to="/admin" />;
  if (!identity.admin && area === "admin")
    return (
      <div className="notice" role="alert">
        هذه المساحة للإدارة المخولة فقط. <Link to="/">العودة إلى حسابي</Link>
      </div>
    );
  if (area === "dashboard") return <Navigate replace to="/" />;
  return (
    <QueryClientProvider client={client}>
      <section className="workspace">
        <div
          className="workspace-nav"
          aria-label={identity.admin ? "جلسة الإدارة" : "جلسة المودل"}
        >
          <span>
            {identity.admin
              ? "إدارة المنصة"
              : `حساب المودل: ${identity.session?.user.email ?? identity.name}`}
          </span>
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
              <Dashboard
                call={call}
                overview={area === "home"}
                accountName={identity.name}
              />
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
