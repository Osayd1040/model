import { useQuery } from "@tanstack/react-query";
import type { Lookups } from "./shared";
export const API = import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public retryAfter = 0,
    public fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}
export async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (typeof options.body === "string")
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(API + path, {
      ...options,
      headers,
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new ApiError(0, "تعذر الاتصال. تحقق من الشبكة ثم أعد المحاولة.");
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      fields?: Record<string, string[]>;
    };
    const raw = response.headers.get("Retry-After");
    const wait = raw
      ? Number(raw) || Math.max(0, (Date.parse(raw) - Date.now()) / 1000)
      : 0;
    throw new ApiError(
      response.status,
      response.status === 429
        ? `طلبات كثيرة. انتظر ${Math.ceil(wait || 60)} ثانية ثم حاول مجددًا.`
        : (data.error ?? "تعذر إكمال الطلب"),
      wait,
      data.fields,
    );
  }
  return response.json();
}
export function useLookups() {
  return useQuery({
    queryKey: ["lookups"],
    queryFn: ({ signal }) => request<Lookups>("/api/lookups", { signal }),
    staleTime: 60 * 60 * 1000,
  });
}
export const media = (id: string, variant = "card") =>
  `${API}/api/media/${encodeURIComponent(id)}/${variant}`;
