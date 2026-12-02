import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from "react-router";
import type { PrivateCall } from "./accounts";
import type { ContactInput } from "./shared";
import { profileStatuses } from "./shared";
import { PrivateImage } from "./dashboard";
import AdminHome from "./admin-home";
import { number } from "./admin-data";

type Summary = {
  id: string;
  name: string;
  status: string;
  updatedAt: number;
  cityName?: string;
  photoCount?: number;
  thumbnailId?: string | null;
};
type Review = {
  profile: Summary & { bio: string; version: number };
  contacts: ContactInput | null;
  assets: { id: string; approved: boolean }[];
};

export default function Admin({ call }: { call: PrivateCall }) {
  const identity = useQuery({
    queryKey: ["identity"],
    queryFn: ({ signal }) =>
      call<{ id: string; admin: boolean }>("/api/private/me", { signal }),
  });
  if (identity.isPending)
    return <p role="status">جارٍ التحقق من صلاحيات الإدارة…</p>;
  if (identity.isError || !identity.data.admin)
    return (
      <div className="notice" role="alert">
        هذه المساحة للإدارة المخولة فقط.
      </div>
    );
  return (
    <Routes>
      <Route index element={<AdminHome call={call} />} />
      <Route path="reviews" element={<AdminReviews call={call} />} />
      <Route path="reviews/:id" element={<AdminDetail call={call} />} />
      <Route path="*" element={<Navigate replace to="/admin" />} />
    </Routes>
  );
}
function AdminReviews({ call }: { call: PrivateCall }) {
  const [params, setParams] = useSearchParams();
  const before = params.get("before") ?? "",
    status = params.get("status") ?? "all";
  const query = useQuery({
    queryKey: ["admin-profiles", before, status],
    queryFn: ({ signal }) =>
      call<{ items: Summary[]; nextCursor: string | null }>(
        "/api/private/admin/profiles?" +
          new URLSearchParams({ before, status }),
        { signal },
      ),
  });
  return (
    <div className="admin-reviews">
      <div className="admin-page-heading">
        <div>
          <h1>ملفات المودلز والمراجعة</h1>
          <p className="muted">
            افتح بطاقة المودل لعرض التفاصيل والصور ومتابعة حالة الملف.
          </p>
        </div>
        <Link className="text-link" to="/admin">
          الرئيسية الإدارية
        </Link>
      </div>
      <label className="admin-status-filter">
        حالة الملف
        <select
          value={status}
          onChange={(e) =>
            setParams(
              e.target.value === "all" ? {} : { status: e.target.value },
            )
          }
        >
          <option value="all">جميع الملفات</option>
          {Object.entries(profileStatuses).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {query.isPending ? (
        <p role="status">جارٍ تحميل ملفات المودلز…</p>
      ) : query.isError ? (
        <div className="notice" role="alert">
          تعذر تحميل الملفات.{" "}
          <button onClick={() => query.refetch()}>إعادة المحاولة</button>
        </div>
      ) : (
        <>
          <ul className="admin-model-cards">
            {query.data.items.map((model) => (
              <li key={model.id}>
                <Link
                  className="admin-model-card"
                  to={"/admin/reviews/" + encodeURIComponent(model.id)}
                >
                  <div className="admin-card-image">
                    {model.thumbnailId ? (
                      <PrivateImage id={model.thumbnailId} />
                    ) : (
                      <span>لم تُضف صورة</span>
                    )}
                  </div>
                  <div className="admin-card-copy">
                    <h2>{model.name}</h2>
                    <p>
                      {model.cityName ?? "المدينة غير محددة"} ·{" "}
                      {number(model.photoCount ?? 0)} صورة
                    </p>
                    <small>
                      آخر تحديث:{" "}
                      <time dateTime={new Date(model.updatedAt).toISOString()}>
                        {new Date(model.updatedAt).toLocaleDateString("ar-SA")}
                      </time>
                    </small>
                  </div>
                  <div className="admin-card-action">
                    <span className="status">
                      {profileStatuses[model.status] ?? model.status}
                    </span>
                    <span className="text-link">
                      {model.status === "pending"
                        ? "مراجعة الملف والتواصل الخاص"
                        : "عرض الملف والتواصل الخاص"}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {!query.data.items.length && (
            <div className="notice">
              <h2>لا توجد ملفات بهذه الحالة</h2>
              <p>ستظهر هنا الملفات عندما تُنشأ أو تُرسل للمراجعة.</p>
              {status !== "all" && (
                <button onClick={() => setParams({})}>عرض جميع الملفات</button>
              )}
            </div>
          )}
          <div className="actions">
            {before && (
              <button
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete("before");
                  setParams(next);
                }}
              >
                الصفحة الأولى
              </button>
            )}
            {query.data.nextCursor && (
              <button
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set("before", query.data.nextCursor!);
                  setParams(next);
                }}
              >
                التالي
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
function AdminDetail({ call }: { call: PrivateCall }) {
  const { id } = useParams();
  return (
    <div className="admin-detail">
      <Link className="text-link" to="/admin/reviews">
        العودة إلى ملفات المودلز
      </Link>
      <h1>تفاصيل ملف المودل</h1>
      <p className="muted">
        راجع البيانات والصور وموافقة صاحب الملف قبل اتخاذ قرار النشر.
      </p>
      <ReviewPanel key={id} id={id ?? ""} call={call} />
    </div>
  );
}
function ReviewPanel({ id, call }: { id: string; call: PrivateCall }) {
  const query = useQuery({
    queryKey: ["review", id],
    queryFn: ({ signal }) =>
      call<Review>(`/api/private/admin/profiles/${id}`, { signal }),
  });
  const [reviewed, setReviewed] = useState<string[]>([]),
    [approvedText, setApprovedText] = useState(false),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState(false);
  const lock = useRef(false),
    client = useQueryClient();
  async function decide(status: string) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    try {
      await call(`/api/private/admin/profiles/${id}/review`, {
        method: "POST",
        body: JSON.stringify({
          status,
          version: query.data!.profile.version,
          reviewedAssets: reviewed,
        }),
      });
      setMessage("حُفظ قرار المراجعة.");
      await client.invalidateQueries();
      setReviewed([]);
      setApprovedText(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر الحفظ");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  if (query.isPending) return <p role="status">جارٍ تحميل المراجعة…</p>;
  if (query.isError) return <p role="alert">{query.error.message}</p>;
  const p = query.data;
  return (
    <section aria-label="مراجعة الملف">
      <h2>{p.profile.name}</h2>
      <p className="status">حالة الملف: {profileStatuses[p.profile.status]}</p>
      <p>{p.profile.bio}</p>
      <h3>تواصل خاص — لا يُنشر</h3>
      <dl className="private-data">
        {Object.entries(p.contacts ?? {})
          .filter(([key]) => key !== "profileId")
          .map(([key, value]) => (
            <div key={key}>
              <dt>
                {(
                  {
                    phone: "الهاتف",
                    whatsapp: "واتساب",
                    email: "البريد",
                    instagram: "إنستغرام",
                    tiktok: "تيك توك",
                    other: "تواصل آخر",
                  } as Record<string, string>
                )[key] ?? key}
              </dt>
              <dd>{value || "لم يُضف"}</dd>
            </div>
          ))}
      </dl>
      {p.profile.status === "pending" ? (
        <fieldset disabled={pending}>
          <legend>مراجعة الصور</legend>
          <div className="asset-list">
            {p.assets.map((a) => (
              <div key={a.id}>
                <PrivateImage id={a.id} call={call} />
                <label>
                  <input
                    type="checkbox"
                    checked={reviewed.includes(a.id)}
                    onChange={(e) =>
                      setReviewed((r) =>
                        e.target.checked
                          ? [...r, a.id]
                          : r.filter((x) => x !== a.id),
                      )
                    }
                  />
                  راجعت الصورة والخصوصية وحقوق النشر
                </label>
              </div>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={approvedText}
              onChange={(e) => setApprovedText(e.target.checked)}
            />
            راجعت البيانات العامة وموافقة صاحب الملف أو ولي الأمر عند الحاجة
          </label>
          <div className="actions">
            <button
              className="button"
              disabled={
                !approvedText ||
                !p.assets.length ||
                reviewed.length !== p.assets.length
              }
              onClick={() => void decide("published")}
            >
              نشر الملف
            </button>
            <button onClick={() => void decide("rejected")}>طلب تعديل</button>
          </div>
        </fieldset>
      ) : (
        <section aria-label="حالة المراجعة">
          <h3>صور الملف</h3>
          <div className="asset-list">
            {p.assets.map((a) => (
              <div key={a.id}>
                <PrivateImage id={a.id} />
                <p>
                  {a.approved
                    ? "تمت الموافقة على الصورة"
                    : "لم تُعتمد الصورة بعد"}
                </p>
              </div>
            ))}
          </div>
          <p>
            {p.profile.status === "published"
              ? "هذا الملف منشور بالفعل. لا يحتاج إلى إعادة نشر ما لم يرسل المودل تعديلات جديدة للمراجعة."
              : "لا توجد مراجعة جديدة مطلوبة حتى يرسل صاحب الملف تعديلاته."}
          </p>
          {p.profile.status === "published" && (
            <button disabled={pending} onClick={() => void decide("draft")}>
              إلغاء النشر
            </button>
          )}
        </section>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
