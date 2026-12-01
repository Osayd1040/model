// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import Dashboard from "../src/dashboard";
import type { PrivateCall } from "../src/accounts";
import { ApiError } from "../src/api";
const profile = {
  id: "isolated-profile",
  status: "draft",
  name: "موهبة اختبار",
  bio: "نبذة تجريبية",
  cityId: "jeddah",
  gender: "female",
  birthDate: "2000-01-01",
  heightCm: 172,
  weightKg: 60,
  specialties: ["acting"],
  tags: [],
  version: 1,
};
const contacts = {
  phone: "0500000000",
  whatsapp: "",
  email: "owner@private.test",
  instagram: "",
  tiktok: "",
  other: "",
};
const owned = { profile, contacts, assets: [] };
const clients: QueryClient[] = [];
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          cities: [{ id: "jeddah", name: "جدة" }],
          specialties: [{ id: "acting", name: "تمثيل" }],
          tags: [],
        }),
        { headers: { "Content-Type": "application/json" } },
      ),
    ),
  );
});
afterEach(() => {
  cleanup();
  clients.forEach((c) => c.clear());
  clients.length = 0;
  vi.unstubAllGlobals();
});
function mount(call: PrivateCall) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clients.push(client);
  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <Dashboard call={call} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
it("retains edited values after a failed save and permits an explicit retry", async () => {
  let fail = true;
  const calls: unknown[] = [];
  const call = vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === "PUT") {
      calls.push(JSON.parse(String(options.body)));
      if (fail) throw new ApiError(500, "تعذر الحفظ في الاختبار");
      return { id: profile.id, version: 2 };
    }
    return owned;
  }) as PrivateCall;
  mount(call);
  const input = await screen.findByDisplayValue(profile.name);
  fireEvent.change(input, { target: { value: "اسم معدّل" } });
  fireEvent.click(screen.getByRole("button", { name: "حفظ البيانات" }));
  await screen.findByText("تعذر الحفظ في الاختبار");
  expect((input as HTMLInputElement).value).toBe("اسم معدّل");
  fail = false;
  fireEvent.click(screen.getByRole("button", { name: "حفظ البيانات" }));
  await screen.findByText(/حُفظ الملف كمسودة/);
  expect(calls).toHaveLength(2);
  expect(calls[1]).toMatchObject({
    name: "اسم معدّل",
    heightCm: 172,
    weightKg: 60,
    version: 1,
  });
});
it("blocks simultaneous submits and advances the saved version safely", async () => {
  let finish: (value: unknown) => void = () => {};
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const writes: unknown[] = [];
  const call = vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === "PUT") {
      writes.push(JSON.parse(String(options.body)));
      return pending;
    }
    return owned;
  }) as PrivateCall;
  mount(call);
  await screen.findByDisplayValue(profile.name);
  const button = screen.getByRole("button", { name: "حفظ البيانات" });
  fireEvent.submit(button.closest("form")!);
  fireEvent.submit(button.closest("form")!);
  await waitFor(() => expect(writes).toHaveLength(1));
  await act(async () => {
    finish({ id: profile.id, version: 2 });
  });
  await screen.findByText(/حُفظ الملف كمسودة/);
  expect(
    (screen.getByRole("button", { name: "حفظ البيانات" }) as HTMLButtonElement)
      .disabled,
  ).toBe(false);
});
it("saves private contacts loaded from the server without public profile fields", async () => {
  let payload: unknown;
  const call = vi.fn(async (path: string, options?: RequestInit) => {
    if (path.endsWith("/contacts") && options?.method === "PUT") {
      payload = JSON.parse(String(options.body));
      return { saved: true };
    }
    return owned;
  }) as PrivateCall;
  mount(call);
  await screen.findByDisplayValue(contacts.email);
  fireEvent.click(screen.getByRole("button", { name: "حفظ التواصل الخاص" }));
  await screen.findByText("حُفظ التواصل الخاص.");
  expect(payload).toEqual(contacts);
});
it("requires explicit gender selection and never guesses a new profile identity", async () => {
  const call = vi.fn(async () => ({
    profile: null,
    contacts: null,
    assets: [],
  })) as PrivateCall;
  mount(call);
  await screen.findByRole("heading", { name: "أكمل ملف موهبتك" });
  const gender = screen.getByRole("combobox", { name: "الجنس" });
  expect(gender).toHaveProperty("value", "");
  fireEvent.click(screen.getByRole("button", { name: "حفظ البيانات" }));
  await screen.findByText("راجع الحقول المحددة");
  expect(call).toHaveBeenCalledTimes(1);
});
