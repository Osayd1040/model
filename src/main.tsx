import React, { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Directory, PublicProfile } from "./public";
import "./style.css";
import "@fontsource/tajawal/arabic-400.css";
import "@fontsource/tajawal/arabic-500.css";
import "@fontsource/tajawal/arabic-700.css";
import { ThemeToggle } from "./theme";
import { Icon } from "./icons";
import { authClient } from "./auth-client";
import { useIdentity } from "./identity";
const Accounts = lazy(() => import("./accounts"));
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 0 },
    mutations: { retry: false },
  },
});
function Home() {
  const identity = useIdentity();
  if (identity.pending)
    return (
      <p className="notice" role="status">
        جارٍ فتح حسابك…
      </p>
    );
  if (identity.error)
    return (
      <div className="notice" role="alert">
        تعذر التحقق من حسابك.{" "}
        <button onClick={identity.refetch}>إعادة المحاولة</button>
      </div>
    );
  if (identity.session) return <Accounts area="home" />;
  return <PublicHome />;
}
function PublicHome() {
  const navigate = useNavigate();
  return (
    <section className="model-hero" aria-labelledby="home-title">
      <img
        className="model-hero-image"
        src="/images/studio-camera.webp"
        alt="كاميرا وعدسات في استوديو تصوير"
        width="820"
        height="620"
        fetchPriority="high"
      />
      <div className="model-hero-content">
        <h1 id="home-title">
          لكل فكرة،
          <br />
          <em>وجه يلهمها.</em>
        </h1>
        <p>
          اكتشف المودلز، أو كن أمام العدسة.
          <br />
          مساحتك لتعرض أعمالك وتبدأ فرصتك القادمة.
        </p>
        <div className="hero-actions">
          <Link className="button" to="/account/sign-up">
            أنشئ ملفك <Icon name="plus" size={20} />
          </Link>
          <Link className="hero-visitor" to="/explore">
            ادخل كزائر <span aria-hidden="true">←</span>
          </Link>
        </div>
        <form
          className="hero-search"
          role="search"
          aria-label="البحث عن موديل"
          onSubmit={(event) => {
            event.preventDefault();
            const q = String(
              new FormData(event.currentTarget).get("q") ?? "",
            ).trim();
            navigate(q ? `/explore?${new URLSearchParams({ q })}` : "/explore");
          }}
        >
          <label htmlFor="home-model-search">ابحث عن موديل</label>
          <div className="hero-search-controls">
            <input
              id="home-model-search"
              name="q"
              type="search"
              maxLength={24}
              placeholder="ابحث ببداية الاسم…"
            />
            <button type="submit">
              <Icon name="search" size={20} />
              <span>بحث</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
function Header() {
  const { pathname } = useLocation();
  const identity = useIdentity();
  const data = identity.session,
    isPending = identity.pending;
  const browsing = pathname === "/explore" || pathname.startsWith("/talent/");
  const [visitor, setVisitor] = useState(() => {
    try {
      return sessionStorage.getItem("saifi-visitor") === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!browsing) return;
    setVisitor(true);
    try {
      sessionStorage.setItem("saifi-visitor", "1");
    } catch {
      /* Browsing still works without storage. */
    }
  }, [browsing]);
  const showNavigation =
    !isPending && !identity.error && (!!data || visitor || browsing);
  return (
    <header className={showNavigation ? "has-navigation" : undefined}>
      <Link className="wordmark" to={identity.admin ? "/admin" : "/"}>
        <span className="brand-frame" aria-hidden="true">
          <Icon name="camera" size={22} />
        </span>
        <span className="brand-name">
          السيفي <b>جروب</b>
        </span>
      </Link>
      {showNavigation && (
        <nav aria-label="التنقل الرئيسي">
          {!identity.admin && (
            <NavLink to="/" end>
              الرئيسية
            </NavLink>
          )}
          {identity.admin ? (
            <>
              <NavLink to="/admin" end>
                الرئيسية الإدارية
              </NavLink>
              <NavLink to="/admin/reviews">ملفات المودلز</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/explore">دليل المودلز</NavLink>
              {data && <NavLink to="/account">حسابي</NavLink>}
            </>
          )}
        </nav>
      )}
      <div className="header-actions">
        <ThemeToggle />
        {!data && !isPending && (
          <Link className="button small" to="/account/sign-in">
            تسجيل دخول
          </Link>
        )}
      </div>
    </header>
  );
}
function PageContent() {
  const { pathname } = useLocation();
  const { data } = authClient.useSession();
  return (
    <main
      id="main"
      className={pathname === "/" && !data ? "home-main" : undefined}
    >
      <PageRoutes />
    </main>
  );
}
function PageRoutes() {
  return (
    <Suspense
      fallback={
        <div className="notice" role="status">
          جارٍ فتح الصفحة…
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Directory />} />
        <Route path="/talent/:id" element={<PublicProfile />} />
        <Route path="/account/*" element={<Accounts />} />
        <Route path="/dashboard" element={<Accounts area="dashboard" />} />
        <Route path="/admin/*" element={<Accounts area="admin" />} />
        <Route path="/index.html" element={<Navigate replace to="/" />} />
        <Route
          path="/explore.html"
          element={<Navigate replace to="/explore" />}
        />
        <Route path="/profile.html" element={<LegacyProfile />} />
        <Route
          path="/dashboard.html"
          element={<Navigate replace to="/dashboard" />}
        />
        <Route
          path="*"
          element={
            <div className="notice">
              <h1>الصفحة غير موجودة</h1>
              <Link to="/explore">استكشف المودلز</Link>
            </div>
          }
        />
      </Routes>
    </Suspense>
  );
}
function LegacyProfile() {
  const id = new URLSearchParams(window.location.search).get("id");
  return id ? (
    <Navigate replace to={`/talent/${encodeURIComponent(id)}`} />
  ) : (
    <div className="notice">
      معرّف الملف مفقود. <Link to="/explore">العودة للدليل</Link>
    </div>
  );
}
class Boundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="notice" role="alert">
        تعذر عرض الصفحة. <a href="/">إعادة تحميل المنصة</a>
      </main>
    ) : (
      this.props.children
    );
  }
}
function App() {
  return (
    <Boundary>
      <BrowserRouter>
        <a className="skip" href="#main">
          انتقل إلى المحتوى
        </a>
        <Header />
        <PageContent />
        <footer>
          <Link className="wordmark" to="/">
            السيفي جروب
          </Link>
          <p>جميع الحقوق محفوظة © 2000 السيفي جروب</p>
          <span>مساحة للمودلز وصنّاع الصورة</span>
        </footer>
      </BrowserRouter>
    </Boundary>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
