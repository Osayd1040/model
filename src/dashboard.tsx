import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { API, ApiError, useLookups } from "./api";
import type { PrivateCall } from "./accounts";
import {
  contactInput,
  profileInput,
  type ProfileInput,
  type ContactInput,
  profileStatuses,
} from "./shared";
import { prepareImage } from "./images";
import { Icon } from "./icons";
type Asset = { id: string; position: number; approved: boolean };
type Owned = {
  profile:
    | (ProfileInput & {
        id: string;
        status: string;
        availability?: "available" | "busy";
        avatarAssetId?: string | null;
        viewCount?: number;
      })
    | null;
  contacts: ContactInput | null;
  assets: Asset[];
};
type FormDraft = Omit<ProfileInput, "gender"> & {
  gender: "male" | "female" | "";
};
const empty: FormDraft = {
  name: "",
  bio: "",
  cityId: "",
  gender: "",
  birthDate: "",
  heightCm: null,
  weightKg: null,
  specialties: ["model"],
  tags: [],
  version: 0,
};
const emptyContacts: ContactInput = {
  phone: "",
  whatsapp: "",
  email: "",
  instagram: "",
  tiktok: "",
  other: "",
};
export default function Dashboard({
  call,
  overview = false,
  accountName = "",
}: {
  call: PrivateCall;
  overview?: boolean;
  accountName?: string;
}) {
  const query = useQuery({
    queryKey: ["owned"],
    queryFn: ({ signal }) => call<Owned>("/api/private/profile", { signal }),
  });
  if (query.isPending) return <p role="status">جارٍ تحميل ملفك…</p>;
  if (query.isError)
    return (
      <div className="notice error" role="alert">
        <p>{query.error.message}</p>
        <button onClick={() => query.refetch()}>إعادة المحاولة</button>
      </div>
    );
  if (overview)
    return (
      <ModelOverview data={query.data} call={call} accountName={accountName} />
    );
  return (
    <Editor
      key={query.data.profile?.id ?? "new"}
      initial={query.data}
      call={call}
    />
  );
}
function ModelOverview({
  data,
  call,
  accountName,
}: {
  data: Owned;
  call: PrivateCall;
  accountName: string;
}) {
  const p = data.profile;
  return (
    <div className="model-overview">
      <section className="model-welcome" aria-labelledby="welcome-title">
        <div className="model-avatar">
          {p?.avatarAssetId ? (
            <PrivateImage key={p.avatarAssetId} id={p.avatarAssetId} />
          ) : (
            <Icon name="camera" size={38} />
          )}
        </div>
        <div>
          <h1 id="welcome-title">أهلًا وسهلًا، {p?.name || accountName}</h1>
          <p>
            {p
              ? "هذه مساحتك لمتابعة ملفك وفرصك القادمة."
              : "ابدأ بإكمال بياناتك وإضافة صورتك الشخصية."}
          </p>
          {p && (
            <p className="status">
              حالة الملف: {profileStatuses[p.status] ?? p.status}
            </p>
          )}
          <div className="actions">
            <Link className="button" to="/account">
              {p ? "تعديل ملفي" : "أكمل ملفك"}
            </Link>
            {p?.status === "published" && (
              <Link to={`/talent/${p.id}`}>عرض ملفي العام</Link>
            )}
          </div>
        </div>
      </section>
      {p && (
        <>
          <section className="model-availability" aria-label="حالة التوفر">
            <h2>هل أنت متوفر للعمل؟</h2>
            <AvailabilityControl call={call} value={p.availability ?? "busy"} />
          </section>
          <section aria-labelledby="model-stats-title">
            <h2 id="model-stats-title">نظرة على ملفك</h2>
            <dl className="model-stats">
              <div>
                <dt>مشاهدات الملف</dt>
                <dd>{p.viewCount ?? 0}</dd>
              </div>
              <div>
                <dt>صور معرضك</dt>
                <dd>{data.assets.length}</dd>
              </div>
            </dl>
            <p className="muted">
              المشاهدات تُحسب من بدء تفعيل العدّاد، بحد أقصى مرة لكل متصفح في
              اليوم. زياراتك وزيارات الإدارة لا تُحتسب.
            </p>
          </section>
          {!p.avatarAssetId && (
            <p className="notice">
              أضف صورتك الشخصية من <Link to="/account">تعديل ملفي</Link>.
            </p>
          )}
        </>
      )}
    </div>
  );
}
function AvailabilityControl({
  call,
  value,
  onChange,
}: {
  call: PrivateCall;
  value: "available" | "busy";
  onChange?: (value: "available" | "busy") => void;
}) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  return (
    <div className="availability-control">
      <span className={`availability ${value}`}>
        <i aria-hidden="true" />
        {value === "available" ? "متوفر للعمل" : "مشغول حاليًا"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={value === "available"}
        aria-label="متوفر للعمل"
        disabled={busy}
        onClick={async () => {
          if (lock.current) return;
          lock.current = true;
          setBusy(true);
          setError("");
          const next = value === "available" ? "busy" : "available";
          try {
            await call("/api/private/availability", {
              method: "PUT",
              body: JSON.stringify({ availability: next }),
            });
            onChange?.(next);
            await client.invalidateQueries({ queryKey: ["owned"] });
          } catch (e) {
            setError(e instanceof Error ? e.message : "تعذر حفظ حالة التوفر");
          } finally {
            lock.current = false;
            setBusy(false);
          }
        }}
      >
        {busy
          ? "جارٍ الحفظ…"
          : value === "available"
            ? "تغيير إلى مشغول"
            : "تغيير إلى متوفر"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
function Editor({ initial, call }: { initial: Owned; call: PrivateCall }) {
  const [form, setForm] = useState<FormDraft>(
    initial.profile
      ? (Object.fromEntries(
          Object.keys(empty).map((key) => [
            key,
            initial.profile![key as keyof ProfileInput],
          ]),
        ) as ProfileInput)
      : empty,
  );
  const [contacts, setContacts] = useState(initial.contacts ?? emptyContacts);
  const [assets, setAssets] = useState(initial.assets ?? []);
  const [profileId, setProfileId] = useState(initial.profile?.id);
  const [status, setStatus] = useState(initial.profile?.status ?? "draft");
  const [availability, setAvailability] = useState(
    initial.profile?.availability ?? "busy",
  );
  const [avatar, setAvatar] = useState(initial.profile?.avatarAssetId ?? null);
  useEffect(() => {
    setStatus(initial.profile?.status ?? "draft");
    setAvailability(initial.profile?.availability ?? "busy");
    setAvatar(initial.profile?.avatarAssetId ?? null);
  }, [
    initial.profile?.status,
    initial.profile?.availability,
    initial.profile?.avatarAssetId,
  ]);
  const [message, setMessage] = useState(""),
    [errors, setErrors] = useState<Record<string, string[]>>({}),
    [pending, setPending] = useState(false);
  const [waitUntil, setWaitUntil] = useState(0),
    [seconds, setSeconds] = useState(0);
  const lock = useRef(false),
    controller = useRef(new AbortController());
  const lookup = useLookups(),
    client = useQueryClient();
  useEffect(() => {
    controller.current = new AbortController();
    return () => controller.current.abort();
  }, []);
  useEffect(() => {
    const timer = setInterval(
      () => setSeconds(Math.max(0, Math.ceil((waitUntil - Date.now()) / 1000))),
      500,
    );
    return () => clearInterval(timer);
  }, [waitUntil]);
  async function action(work: () => Promise<void>) {
    if (lock.current || Date.now() < waitUntil) return;
    lock.current = true;
    setPending(true);
    setMessage("");
    try {
      await work();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إكمال الطلب");
      if (error instanceof ApiError) {
        setErrors(error.fields ?? {});
        if (error.status === 429)
          setWaitUntil(Date.now() + (error.retryAfter || 60) * 1000);
      }
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  const send = <T,>(path: string, method: string, body?: unknown) =>
    call<T>(path, {
      method,
      body:
        body instanceof FormData
          ? body
          : body === undefined
            ? undefined
            : JSON.stringify(body),
      signal: controller.current.signal,
    });
  function field<K extends keyof FormDraft>(key: K, value: FormDraft[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: [] }));
  }
  async function save() {
    const parsed = profileInput.safeParse(form);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      setMessage("راجع الحقول المحددة");
      return;
    }
    const result = await send<{ id: string; version: number }>(
      "/api/private/profile",
      "PUT",
      parsed.data,
    );
    setProfileId(result.id);
    setForm((f) => ({ ...f, version: result.version }));
    setStatus("draft");
    setErrors({});
    setMessage(
      "حُفظ الملف كمسودة. يمكنك إدارة الصور والتواصل ثم إرساله للمراجعة.",
    );
    await client.invalidateQueries({ queryKey: ["owned"] });
  }
  const error = (key: string) =>
    errors[key]?.length ? (
      <span id={`error-${key}`} className="field-error">
        {errors[key][0]}
      </span>
    ) : null;
  function textField(
    key: "name" | "bio" | "birthDate",
    label: string,
    type = "text",
  ) {
    return (
      <label className={key === "bio" ? "full" : ""}>
        {label}
        {key === "bio" ? (
          <textarea
            value={form[key]}
            onChange={(e) => field(key, e.target.value)}
            aria-invalid={!!errors[key]?.length}
            aria-describedby={errors[key]?.length ? `error-${key}` : undefined}
          />
        ) : (
          <input
            type={type}
            value={form[key]}
            onChange={(e) => field(key, e.target.value)}
            aria-invalid={!!errors[key]?.length}
            aria-describedby={errors[key]?.length ? `error-${key}` : undefined}
          />
        )}{" "}
        {error(key)}
      </label>
    );
  }
  async function refreshAssets() {
    const owned = await call<Owned>("/api/private/profile", {
      signal: controller.current.signal,
    });
    setAssets(owned.assets);
    if (owned.profile) {
      setForm((f) => ({ ...f, version: owned.profile!.version }));
      setStatus(owned.profile.status);
      setAvailability(owned.profile.availability ?? "busy");
      setAvatar(owned.profile.avatarAssetId ?? null);
    }
  }
  return (
    <>
      <h1>{profileId ? "تعديل ملفي" : "أكمل ملفك"}</h1>
      <p className="status">حالة الملف: {profileStatuses[status]}</p>
      <p className="muted">
        أي تعديل للبيانات أو الصور يعيد الملف إلى المسودة للمراجعة. معلومات
        التواصل وتاريخ الميلاد لا تظهر للعامة.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void action(save);
        }}
      >
        <fieldset disabled={pending || seconds > 0}>
          <legend>البيانات العامة</legend>
          {profileId && (
            <AvailabilityControl
              call={call}
              value={availability}
              onChange={setAvailability}
            />
          )}
          <div className="form-grid">
            {textField("name", "الاسم المهني")}
            {textField("birthDate", "تاريخ الميلاد — خاص", "date")}
            <label>
              الجنس
              <select
                value={form.gender}
                onChange={(e) =>
                  field("gender", e.target.value as "male" | "female")
                }
              >
                <option value="">اختر الجنس</option>
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
              {error("gender")}
            </label>
            <label>
              المدينة
              <select
                value={form.cityId}
                onChange={(e) => field("cityId", e.target.value)}
              >
                <option value="">اختر المدينة</option>
                {lookup.data?.cities.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              {error("cityId")}
            </label>
            {textField("bio", "النبذة — دون أرقام أو روابط تواصل")}
            {(["heightCm", "weightKg"] as const).map((key) => (
              <label key={key}>
                {key === "heightCm"
                  ? "الطول بالسنتيمتر — اختياري"
                  : "الوزن بالكيلوجرام — اختياري"}
                <input
                  type="number"
                  step="0.1"
                  value={form[key] ?? ""}
                  onChange={(e) =>
                    field(key, e.target.value ? Number(e.target.value) : null)
                  }
                />
                {error(key)}
              </label>
            ))}
          </div>
          <h2>المهارات والهوايات</h2>
          <div className="check-list">
            {lookup.data?.tags.map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={form.tags.includes(x.id)}
                  onChange={(e) =>
                    field(
                      "tags",
                      e.target.checked
                        ? [...form.tags, x.id]
                        : form.tags.filter((id) => id !== x.id),
                    )
                  }
                />
                {x.name}
              </label>
            ))}
          </div>
          <div className="actions">
            <button className="button" type="submit">
              {pending ? "جارٍ الحفظ…" : "حفظ البيانات"}
            </button>
            {profileId && status === "published" && (
              <Link to={`/talent/${profileId}`}>عرض الملف العام</Link>
            )}
          </div>
        </fieldset>
      </form>
      {lookup.isError && (
        <p className="error">
          تعذر تحميل خيارات الحقول. أعد تحميل الصفحة بعد حفظ مدخلاتك.
        </p>
      )}
      {profileId && (
        <>
          <fieldset disabled={pending || seconds > 0}>
            <legend>الصورة الشخصية</legend>
            <div className="profile-photo-editor">
              <div className="model-avatar">
                {avatar ? (
                  <PrivateImage key={avatar} id={avatar} />
                ) : (
                  <Icon name="camera" size={38} />
                )}
              </div>
              <label>
                إضافة صورة شخصية
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const input = e.currentTarget,
                      file = input.files?.[0];
                    if (file)
                      void action(async () => {
                        const prepared = await prepareImage(file);
                        const uploaded = await send<{ id: string }>(
                          "/api/private/assets",
                          "POST",
                          prepared,
                        );
                        await send("/api/private/avatar", "PUT", {
                          assetId: uploaded.id,
                        });
                        await refreshAssets();
                        await client.invalidateQueries({ queryKey: ["owned"] });
                        input.value = "";
                        setMessage(
                          "حُفظت الصورة الشخصية. أرسل ملفك للمراجعة بعد الانتهاء.",
                        );
                      });
                  }}
                />
              </label>
            </div>
            <p className="muted">
              يمكنك أيضًا اختيار صورة من معرضك بالزر الموجود تحتها. الصور الجديدة
              تُراجع قبل ظهورها للزوار.
            </p>
          </fieldset>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action(async () => {
                const parsed = contactInput.safeParse(contacts);
                if (!parsed.success)
                  throw new Error("راجع بيانات التواصل والبريد الإلكتروني");
                await send("/api/private/contacts", "PUT", parsed.data);
                setMessage("حُفظ التواصل الخاص.");
              });
            }}
          >
            <fieldset disabled={pending || seconds > 0}>
              <legend>التواصل الخاص</legend>
              <div className="form-grid">
                {Object.entries({
                  phone: "الهاتف",
                  whatsapp: "WhatsApp",
                  email: "البريد الخاص",
                  instagram: "Instagram",
                  tiktok: "TikTok",
                  other: "تواصل آخر",
                }).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      dir="ltr"
                      type={key === "email" ? "email" : "text"}
                      value={contacts[key as keyof ContactInput]}
                      onChange={(e) =>
                        setContacts((c) => ({ ...c, [key]: e.target.value }))
                      }
                    />
                  </label>
                ))}
              </div>
              <button className="button" type="submit">
                حفظ التواصل الخاص
              </button>
            </fieldset>
          </form>
          <fieldset disabled={pending || seconds > 0}>
            <legend>معرض الأعمال</legend>
            <p className="muted">
              حتى 12 صورة، دون تواصل مكتوب. تُزال البيانات الوصفية ويُنشأ ثلاثة
              أحجام قبل الرفع. الصور الجديدة تنتظر مراجعة الإدارة.
            </p>
            <label>
              إضافة صورة
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file)
                    void action(async () => {
                      const data = await prepareImage(file);
                      await send("/api/private/assets", "POST", data);
                      await refreshAssets();
                      setMessage("رُفعت الصورة وتنتظر المراجعة.");
                      e.target.value = "";
                    });
                }}
              />
            </label>
            <div className="asset-list">
              {[...assets]
                .sort((a, b) => a.position - b.position)
                .map((a, i, ordered) => (
                  <div className="asset-item" key={a.id}>
                    <PrivateImage id={a.id} call={call} />
                    <p>
                      {a.approved ? "مراجعة مكتملة" : "بانتظار مراجعة الصورة"}
                    </p>
                    <div className="actions">
                      <button
                        type="button"
                        disabled={avatar === a.id}
                        onClick={() =>
                          void action(async () => {
                            await send("/api/private/avatar", "PUT", {
                              assetId: a.id,
                            });
                            setAvatar(a.id);
                            await client.invalidateQueries({
                              queryKey: ["owned"],
                            });
                            setMessage("حُفظت صورتك الشخصية.");
                          })
                        }
                      >
                        {avatar === a.id
                          ? "صورتك الشخصية"
                          : "استخدام كصورة شخصية"}
                      </button>
                      <button
                        disabled={i === 0}
                        onClick={() =>
                          void action(async () => {
                            const ids = ordered.map((x) => x.id);
                            [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
                            await send("/api/private/assets/order", "PUT", ids);
                            await refreshAssets();
                          })
                        }
                      >
                        تقديم الصورة
                      </button>
                      <button
                        onClick={() =>
                          void action(async () => {
                            await send(`/api/private/assets/${a.id}`, "DELETE");
                            await refreshAssets();
                            setMessage("حُذفت الصورة.");
                          })
                        }
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
            </div>
            <div className="actions">
              <button
                className="button"
                disabled={
                  !assets.length || !["draft", "rejected"].includes(status)
                }
                onClick={() =>
                  void action(async () => {
                    await send("/api/private/submit", "POST");
                    await refreshAssets();
                    setMessage("أُرسل الملف للمراجعة.");
                  })
                }
              >
                {status === "published"
                  ? "ملفك منشور"
                  : status === "pending"
                    ? "الملف قيد المراجعة"
                    : "إرسال الملف للمراجعة"}
              </button>
            </div>
          </fieldset>
        </>
      )}
      {seconds > 0 && <p role="status">يمكنك المحاولة بعد {seconds} ثانية.</p>}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </>
  );
}
export function PrivateImage({ id }: { id: string; call?: PrivateCall }) {
  const [url, setUrl] = useState(""); // The authenticated fetch is supplied by PrivateSession; blobs never use query caches.
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    void (async () => {
      try {
        const response = await fetch(
          `${API}/api/private/assets/${encodeURIComponent(id)}/card`,
          {
            credentials: "same-origin",
            signal: controller.signal,
            cache: "no-store",
          },
        );
        if (!response.ok) return;
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        /* Unavailable image stays explicit. */
      }
    })();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  return url ? (
    <img src={url} alt="صورة من ملف المودل" width="480" height="600" />
  ) : (
    <p>الصورة غير متاحة أو جارٍ تحميلها</p>
  );
}
