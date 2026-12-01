import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  Navigate,
} from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Directory, PublicProfile } from "./public";
import "./style.css";
import "@fontsource/tajawal/arabic-400.css";
import "@fontsource/tajawal/arabic-500.css";
import "@fontsource/tajawal/arabic-700.css";
import { ThemeToggle } from "./theme";
import { Icon } from "./icons";
const Accounts = lazy(() => import("./accounts"));
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 0 },
    mutations: { retry: false },
  },
});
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
        <header>
          <Link className="wordmark" to="/">
            <span className="brand-frame" aria-hidden="true">
              <Icon name="camera" size={22} />
            </span>
            <span className="brand-name">
              السيفي <b>جروب</b>
            </span>
          </Link>
          <nav aria-label="التنقل الرئيسي">
            <NavLink to="/" end>
              الرئيسية
            </NavLink>
            <NavLink to="/explore">دليل المواهب</NavLink>
            <NavLink to="/account">حسابي</NavLink>
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <Link className="button small" to="/dashboard">
              <Icon name="plus" size={18} />
              أنشئ ملفك
            </Link>
          </div>
        </header>
        <main id="main">
          <Suspense
            fallback={
              <div className="notice" role="status">
                جارٍ فتح الصفحة…
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Directory home />} />
              <Route path="/explore" element={<Directory />} />
              <Route path="/talent/:id" element={<PublicProfile />} />
              <Route path="/account/*" element={<Accounts />} />
              <Route
                path="/dashboard"
                element={<Accounts area="dashboard" />}
              />
              <Route path="/admin" element={<Accounts area="admin" />} />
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
                    <Link to="/explore">استكشف المواهب</Link>
                  </div>
                }
              />
            </Routes>
          </Suspense>
        </main>
        <footer>
          <Link className="wordmark" to="/">
            السيفي جروب
          </Link>
          <p>جميع الحقوق محفوظة © 2000 السيفي جروب</p>
          <span>مساحة للمواهب والأعمال الإبداعية</span>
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
