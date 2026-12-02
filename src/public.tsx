import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import type { Talent } from "./shared";
import { ageLabels } from "./catalog";
import { media, request, useLookups } from "./api";
import { Icon } from "./icons";
type Page = { items: Talent[]; count: number; nextCursor: string | null };
export function Directory() {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [params, setParams] = useSearchParams(),
    [search, setSearch] = useState(params.get("q") ?? "");
  const lookup = useLookups();
  useEffect(() => {
    setSearch(params.get("q") ?? "");
  }, [params]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== (params.get("q") ?? "")) {
        const p = new URLSearchParams(params);
        p.delete("cursor");
        if (search.trim()) p.set("q", search.trim());
        else p.delete("q");
        setParams(p, { replace: true });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [search, params, setParams]);
  const filters = new URLSearchParams(params);
  filters.set("limit", "12");
  const query = useQuery({
    queryKey: ["talents", filters.toString()],
    queryFn: ({ signal }) =>
      request<Page>(`/api/talents?${filters}`, { signal }),
    gcTime: 0,
  });
  function change(key: string, value: string) {
    const p = new URLSearchParams(params);
    p.delete("cursor");
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p);
  }
  const select = (
    key: string,
    label: string,
    options: { id: string; name: string }[],
  ) => (
    <label key={key}>
      {label}
      <select
        value={params.get(key) ?? ""}
        onChange={(e) => change(key, e.target.value)}
      >
        <option value="">الكل</option>
        {options.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  );
  const active = [...params.entries()].filter(([key]) => key !== "cursor");
  const labelFor = (key: string, v: string) =>
    key === "city"
      ? lookup.data?.cities.find((x) => x.id === v)?.name
      : key === "specialty"
        ? lookup.data?.specialties.find((x) => x.id === v)?.name
        : key === "tag"
          ? lookup.data?.tags.find((x) => x.id === v)?.name
          : key === "gender"
            ? v === "male"
              ? "ذكر"
              : "أنثى"
            : key === "age"
              ? ageLabels[v as keyof typeof ageLabels]
              : v;
  return (
    <>
      <section className="intro compact">
        <div>
          <h1>دليل المودلز</h1>
          <p>اكتشف الوجوه التي تناسب فكرتك، وتعرّف على أعمالها.</p>
        </div>
      </section>
      <section className="directory" aria-labelledby="directory-title">
        <div className={"section-title gallery-heading"}>
          <div>
            <h2 id="directory-title">الملفات المنشورة</h2>
          </div>
          <span>تصفّح بحرية، دون تسجيل</span>
        </div>
        <form
          className="filters"
          onSubmit={(e) => e.preventDefault()}
          aria-label="البحث والتصفية"
        >
          <div className="filter-toolbar">
            <label className="search">
              الاسم المهني
              <span className="search-input">
                <Icon name="search" />
                <input
                  type="search"
                  value={search}
                  maxLength={24}
                  placeholder="ابحث ببداية الاسم…"
                  onChange={(e) => setSearch(e.target.value)}
                />
              </span>
            </label>
            <button
              className="filter-toggle"
              type="button"
              aria-expanded={advancedOpen}
              aria-controls="advanced-filters"
              onClick={() => setAdvancedOpen((open) => !open)}
            >
              <Icon name="filters" size={18} />
              فلاتر إضافية
            </button>
          </div>
          <div
            className="advanced-grid"
            id="advanced-filters"
            hidden={!advancedOpen}
          >
            {select("city", "المدينة", lookup.data?.cities ?? [])}
            {select("gender", "الجنس", [
              { id: "male", name: "ذكر" },
              { id: "female", name: "أنثى" },
            ])}
            {select(
              "age",
              "الفئة العمرية",
              Object.entries(ageLabels).map(([id, name]) => ({ id, name })),
            )}
            {select("tag", "مهارة أو هواية", lookup.data?.tags ?? [])}
          </div>
        </form>
        {lookup.isError && (
          <p role="alert">
            تعذر تحميل خيارات البحث.{" "}
            <button onClick={() => lookup.refetch()}>إعادة المحاولة</button>
          </p>
        )}
        <div className="results-meta" aria-live="polite">
          <span>
            {query.data
              ? `${query.data.count} ملف في هذه الصفحة`
              : "نتائج البحث"}
          </span>
          {active.length > 0 && (
            <>
              <ul className="chips" aria-label="الفلاتر النشطة">
                {active.map(([key, value]) => (
                  <li key={key}>
                    <button onClick={() => change(key, "")}>
                      {labelFor(key, value) ?? value} <span aria-hidden>×</span>
                      <span className="sr-only">إزالة الفلتر</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                className="quiet"
                onClick={() => {
                  setSearch("");
                  setParams({});
                }}
              >
                مسح الكل
              </button>
            </>
          )}
        </div>
        {query.isPending ? (
          <div className="notice" role="status">
            جارٍ تحميل المودلز…
          </div>
        ) : query.isError ? (
          <div className="notice error" role="alert">
            <h3>تعذر تحميل الدليل</h3>
            <p>{query.error.message}</p>
            <button onClick={() => query.refetch()}>إعادة المحاولة</button>
          </div>
        ) : query.data.items.length === 0 ? (
          <div className="notice">
            <span className="empty-icon">
              <Icon name={active.length ? "search" : "people"} size={28} />
            </span>
            <h3>
              {active.length
                ? "لا توجد ملفات تطابق البحث"
                : "لم تُنشر ملفات في الدليل بعد"}
            </h3>
            <p>
              {active.length
                ? "جرّب تقليل الفلاتر أو تغيير بداية الاسم."
                : "يمكنك إنشاء ملفك كمودل وإرساله للمراجعة."}
            </p>
            <Link
              className="text-link"
              to={active.length ? "/explore" : "/dashboard"}
            >
              {active.length ? "عرض كل المودلز" : "إنشاء ملف مودل"}
            </Link>
          </div>
        ) : (
          <div className="talent-grid">
            {query.data.items.map((talent, i) => (
              <Link
                className="talent-card"
                key={talent.id}
                to={`/talent/${talent.id}`}
              >
                <div className="portrait">
                  {talent.assets[0] ? (
                    <img
                      src={media(talent.assets[0].id)}
                      alt={`أعمال ${talent.name}`}
                      width="480"
                      height="600"
                      loading={i < 2 ? "eager" : "lazy"}
                      fetchPriority={i === 0 ? "high" : "auto"}
                    />
                  ) : (
                    <span>لم تُضف صورة</span>
                  )}
                  {labelFor("city", talent.cityId) && (
                    <span className="city-tag">
                      <Icon name="pin" size={14} />
                      {labelFor("city", talent.cityId)}
                    </span>
                  )}
                </div>
                <div className="card-caption">
                  <h3>{talent.name}</h3>
                  <span
                    className={`availability ${talent.availability ?? "busy"}`}
                  >
                    <i aria-hidden="true" />
                    {talent.availability === "available"
                      ? "متوفر للعمل"
                      : "مشغول حاليًا"}
                  </span>
                  <span>{labelFor("city", talent.cityId)}</span>
                </div>
                <p>
                  {talent.specialties
                    .map((id) => labelFor("specialty", id))
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        )}
        <div className="pagination">
          {params.get("cursor") && (
            <button onClick={() => change("cursor", "")}>الصفحة الأولى</button>
          )}
          {query.data?.nextCursor && (
            <button
              onClick={() => {
                const p = new URLSearchParams(params);
                p.set("cursor", query.data!.nextCursor!);
                setParams(p);
                document.getElementById("directory-title")?.scrollIntoView();
              }}
            >
              الصفحة التالية
            </button>
          )}
        </div>
      </section>
    </>
  );
}
export function PublicProfile() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ["talent", id],
    queryFn: ({ signal }) =>
      request<Talent>(`/api/talents/${encodeURIComponent(id ?? "")}`, {
        signal,
      }),
    gcTime: 0,
  });
  const lookup = useLookups();
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    if (!query.data?.id) return;
    const controller = new AbortController();
    void request(`/api/talents/${encodeURIComponent(query.data.id)}/visit`, {
      method: "POST",
      signal: controller.signal,
    }).catch(() => {});
    return () => controller.abort();
  }, [query.data?.id]);
  if (query.isPending)
    return (
      <div className="notice" role="status">
        جارٍ تحميل الملف…
      </div>
    );
  if (query.isError)
    return (
      <div className="notice" role="alert">
        <h1>تعذر عرض الملف</h1>
        <p>{query.error.message}</p>
        <Link to="/explore">العودة إلى الدليل</Link>
      </div>
    );
  const p = query.data;
  return (
    <article className="profile">
      <Link className="text-link" to="/explore">
        العودة إلى دليل المودلز
      </Link>
      <div className="profile-heading">
        {p.avatarAssetId && (
          <img
            className="public-avatar"
            src={media(p.avatarAssetId)}
            alt={`الصورة الشخصية لـ${p.name}`}
            width="96"
            height="96"
          />
        )}
        <h1>{p.name}</h1>
        <span className={`availability ${p.availability ?? "busy"}`}>
          <i aria-hidden="true" />
          {p.availability === "available" ? "متوفر للعمل" : "مشغول حاليًا"}
        </span>
        <p>
          {lookup.data?.cities.find((x) => x.id === p.cityId)?.name} · {p.age}{" "}
          سنة · {p.gender === "male" ? "ذكر" : "أنثى"}
        </p>
      </div>
      <div className="profile-layout">
        <div className="gallery">
          {p.assets.map((a, i) => (
            <button
              key={a.id}
              aria-label={`تكبير الصورة ${i + 1}`}
              onClick={() => {
                setSelected(a.id);
                dialog.current?.showModal();
              }}
            >
              <img
                src={media(a.id, "profile")}
                alt={`عمل ${i + 1} من معرض ${p.name}`}
                width="640"
                height="800"
                loading={i ? "lazy" : "eager"}
              />
            </button>
          ))}
        </div>
        <aside>
          <h2>عن المودل</h2>
          <p>{p.bio || "لم تُضف نبذة بعد."}</p>
          <h2>التخصصات</h2>
          <p>
            {p.specialties
              .map(
                (id) => lookup.data?.specialties.find((x) => x.id === id)?.name,
              )
              .join(" · ")}
          </p>
          {(p.heightCm || p.weightKg) && (
            <>
              <h2>المقاسات</h2>
              <dl>
                {p.heightCm && (
                  <>
                    <dt>الطول</dt>
                    <dd>{p.heightCm} سم</dd>
                  </>
                )}
                {p.weightKg && (
                  <>
                    <dt>الوزن</dt>
                    <dd>{p.weightKg} كجم</dd>
                  </>
                )}
              </dl>
            </>
          )}
          {p.tags.length > 0 && (
            <>
              <h2>المهارات والهوايات</h2>
              <p>
                {p.tags
                  .map((id) => lookup.data?.tags.find((x) => x.id === id)?.name)
                  .join(" · ")}
              </p>
            </>
          )}
        </aside>
      </div>
      <dialog
        aria-label="عرض الصورة مكبرة"
        ref={dialog}
        onClose={() => setSelected(null)}
      >
        <button
          className="dialog-close"
          onClick={() => dialog.current?.close()}
        >
          إغلاق الصورة
        </button>
        {selected && (
          <img
            className="zoom"
            src={media(selected, "zoom")}
            alt={`صورة مكبرة من أعمال ${p.name}`}
          />
        )}
      </dialog>
    </article>
  );
}
