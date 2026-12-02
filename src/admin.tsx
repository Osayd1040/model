import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { PrivateCall } from "./accounts";
import type { ContactInput } from "./shared";
import { profileStatuses } from "./shared";
import { PrivateImage } from "./dashboard";
type Summary = { id: string; name: string; status: string; updatedAt: number };
type Review = {
  profile: Summary & { bio: string; version: number };
  contacts: ContactInput | null;
  assets: { id: string; approved: boolean }[];
};
export default function Admin({ call }: { call: PrivateCall }) {
  const [selected, setSelected] = useState(""),
    [before, setBefore] = useState("");
  const identity = useQuery({
    queryKey: ["identity"],
    queryFn: ({ signal }) =>
      call<{ id: string; admin: boolean }>("/api/private/me", { signal }),
  });
  const query = useQuery({
    queryKey: ["admin-profiles", before],
    enabled: identity.data?.admin === true,
    queryFn: ({ signal }) =>
      call<{ items: Summary[]; nextCursor: string | null }>(
        `/api/private/admin/profiles?before=${encodeURIComponent(before)}`,
        { signal },
      ),
  });
  const audit = useQuery({
    queryKey: ["audit"],
    enabled: identity.data?.admin === true,
    queryFn: ({ signal }) =>
      call<{
        items: {
          id: string;
          actorId: string;
          action: string;
          profileId: string;
          createdAt: number;
        }[];
      }>("/api/private/admin/audit", { signal }),
  });
  if (identity.isPending) return <p role="status">جارٍ التحقق من الصلاحيات…</p>;
  if (identity.isError || !identity.data.admin)
    return (
      <div className="notice" role="alert">
        هذه المساحة للإدارة المخولة فقط.
      </div>
    );
  return (
    <>
      <h1>مراجعة المودلز</h1>
      <p>
        راجع النصوص والصور وموافقة النشر، خاصة صور القاصرين. لا تنشر صورة تحمل
        معلومات تواصل.
      </p>
      {query.isPending ? (
        <p role="status">جارٍ تحميل الملفات…</p>
      ) : query.isError ? (
        <p role="alert">
          تعذر التحميل.{" "}
          <button onClick={() => query.refetch()}>إعادة المحاولة</button>
        </p>
      ) : (
        <>
          <ul className="admin-list">
            {query.data.items.map((p) => (
              <li key={p.id}>
                <span>
                  {p.name} — {profileStatuses[p.status] ?? p.status}
                </span>
                <button onClick={() => setSelected(p.id)}>
                  {p.status === "pending"
                    ? "مراجعة الملف والتواصل الخاص"
                    : "عرض الملف والتواصل الخاص"}
                </button>
              </li>
            ))}
          </ul>
          {query.data.items.length === 0 && <p>لا توجد ملفات في هذه الصفحة.</p>}
          <div className="actions">
            {before && (
              <button onClick={() => setBefore("")}>الصفحة الأولى</button>
            )}
            {query.data.nextCursor && (
              <button onClick={() => setBefore(query.data.nextCursor!)}>
                التالي
              </button>
            )}
          </div>
        </>
      )}
      {selected && <ReviewPanel key={selected} id={selected} call={call} />}
      <h2>آخر العمليات الإدارية</h2>
      {audit.isError ? (
        <p role="alert">تعذر تحميل السجل.</p>
      ) : (
        <ul className="admin-list">
          {audit.data?.items.map((x) => (
            <li key={x.id}>
              <span>
                {(
                  {
                    review_private: "عرض الملف الخاص",
                    publication_published: "نشر الملف",
                    publication_draft: "إلغاء النشر",
                    publication_rejected: "طلب تعديل",
                    "console:grant": "منح صلاحية الإدارة",
                    "console:revoke": "إلغاء صلاحية الإدارة",
                  } as Record<string, string>
                )[x.action] ?? "عملية إدارية"}{" "}
                — {x.profileId}
              </span>
              <time>{new Date(x.createdAt).toLocaleString("ar-SA")}</time>
            </li>
          ))}
        </ul>
      )}
    </>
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
