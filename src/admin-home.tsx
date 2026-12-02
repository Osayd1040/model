import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import type { PrivateCall } from "./accounts";
import { type AdminOverview, auditLabels, number } from "./admin-data";

export default function AdminHome({ call }: { call: PrivateCall }) {
  const query = useQuery({
    queryKey: ["admin-overview"],
    queryFn: ({ signal }) =>
      call<AdminOverview>("/api/private/admin/overview", { signal }),
    staleTime: 30000,
  });
  if (query.isPending)
    return (
      <p className="notice" role="status">
        جارٍ تحميل إحصائيات الإدارة…
      </p>
    );
  if (query.isError)
    return (
      <div className="notice" role="alert">
        <h1>تعذر تحميل إحصائيات الإدارة</h1>
        <button onClick={() => query.refetch()}>إعادة المحاولة</button>
      </div>
    );
  const {
    profiles: p,
    photos,
    accounts,
    topModels,
    audit,
    generatedAt,
  } = query.data;
  const breakdown = (
    title: string,
    rows: [string, number][],
    note?: string,
  ) => (
    <section className="admin-breakdown">
      <h2>{title}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{number(value)}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="muted">{note}</p>}
    </section>
  );
  return (
    <div className="admin-home">
      <div className="admin-page-heading">
        <div>
          <h1>نظرة عامة على المنصة</h1>
          <p className="muted">
            متابعة المودلز والمحتوى والحسابات من مكان واحد.
          </p>
        </div>
        <button disabled={query.isFetching} onClick={() => query.refetch()}>
          {query.isFetching ? "جارٍ التحديث…" : "تحديث الإحصائيات"}
        </button>
      </div>
      <dl className="admin-totals" aria-label="إجماليات المنصة">
        {[
          ["ملفات المودلز", p.total],
          ["قيد المراجعة", p.pending],
          ["صور المعرض", photos.total],
          ["حسابات المودلز", accounts.models],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{number(Number(value))}</dd>
          </div>
        ))}
      </dl>
      <div className="admin-review-callout">
        <div>
          <h2>
            {p.pending
              ? `${number(p.pending)} ملف بانتظار قرارك`
              : "لا توجد ملفات بانتظار المراجعة"}
          </h2>
          <p>
            {p.pending
              ? "افتح الملفات المرسلة وراجع البيانات والصور قبل اتخاذ القرار."
              : "يمكنك تصفح الملفات المنشورة والمسودات من صفحة المودلز."}
          </p>
        </div>
        <Link
          className="button"
          to={p.pending ? "/admin/reviews?status=pending" : "/admin/reviews"}
        >
          فتح ملفات المودلز
        </Link>
      </div>
      <div className="admin-breakdowns">
        {breakdown("حالة ملفات المودلز", [
          ["منشورة", p.published],
          ["قيد المراجعة", p.pending],
          ["مسودات", p.draft],
          ["تحتاج تعديلًا", p.rejected],
        ])}
        {breakdown(
          "الصور والتوفر",
          [
            ["صور معتمدة", photos.approved],
            ["صور غير معتمدة", photos.unapproved],
            ["مودلز متوفرون للعمل", p.available],
            ["مودلز مشغولون", p.busy],
          ],
          `التوفر للملفات المنشورة فقط. حجم الصور المسجلة: ${new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 1 }).format(photos.bytes / 1048576)} ميجابايت. الصور غير المعتمدة قد تكون ضمن مسودات لم تُرسل للمراجعة.`,
        )}
        {breakdown(
          "الحسابات والتسجيلات",
          [
            ["حسابات مودلز مؤكدة بالبريد", accounts.verifiedModels],
            ["حسابات مودلز غير مؤكدة", accounts.unverifiedModels],
            ["تسجيلات آخر ٧ أيام", accounts.new7Days],
            ["تسجيلات آخر ٣٠ يومًا", accounts.new30Days],
            ["حسابات الإدارة", accounts.administrators],
          ],
          "التسجيلات تخص الحسابات غير الإدارية. تأكيد البريد لا يعني اعتماد الملف للنشر.",
        )}
      </div>
      <div className="admin-insights">
        <section className="admin-breakdown">
          <h2>مشاهدات الملفات</h2>
          <p className="admin-views-total">
            {number(p.views)} <span>مشاهدة مسجلة</span>
          </p>
          <p className="muted">
            إجمالي المشاهدات منذ تفعيل العدّاد، مع استبعاد صاحب الملف والإدارة
            وإزالة التكرار اليومي.
          </p>
          <h3>الأكثر مشاهدة بين الملفات المنشورة</h3>
          {topModels.length ? (
            <ol className="admin-ranked-list">
              {topModels.map((model) => (
                <li key={model.id}>
                  <Link to={`/admin/reviews/${encodeURIComponent(model.id)}`}>
                    {model.name}
                    <small>{model.cityName}</small>
                  </Link>
                  <span>{number(model.viewCount)} مشاهدة</span>
                </li>
              ))}
            </ol>
          ) : (
            <p>لم تُسجّل مشاهدات للملفات المنشورة بعد.</p>
          )}
        </section>
        <section className="admin-breakdown">
          <h2>آخر العمليات الإدارية</h2>
          {audit.length ? (
            <ul className="admin-audit-list">
              {audit.map((item) => (
                <li key={item.id}>
                  <div>
                    {auditLabels[item.action] ?? "عملية إدارية"}
                    {item.profileName && <small>{item.profileName}</small>}
                  </div>
                  <time dateTime={new Date(item.createdAt).toISOString()}>
                    {new Date(item.createdAt).toLocaleString("ar-SA", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p>لا توجد عمليات إدارية مسجلة بعد.</p>
          )}
        </section>
      </div>
      <p className="muted admin-updated">
        آخر تحديث:{" "}
        <time dateTime={new Date(generatedAt).toISOString()}>
          {new Date(generatedAt).toLocaleString("ar-SA")}
        </time>
      </p>
    </div>
  );
}
