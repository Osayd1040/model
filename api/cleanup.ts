import type { Bindings } from "./index";
// Bounded orphan collection; 50 objects / invocation, one indexed DB lookup for all prefixes.
export async function cleanup(env: Bindings) {
  const state = await env.DB.prepare(
    "SELECT value FROM maintenance_state WHERE key='r2_cursor'",
  ).first<{ value: string }>();
  const page = await env.MEDIA.list({
    limit: 50,
    cursor: state?.value || undefined,
  });
  const prefixes = [
    ...new Set(page.objects.map((o) => o.key.split("/").slice(0, 2).join("/"))),
  ];
  const existing = prefixes.length
    ? (
        await env.DB.prepare(
          `SELECT object_prefix FROM portfolio_assets WHERE object_prefix IN (${prefixes.map(() => "?").join(",")})`,
        )
          .bind(...prefixes)
          .all<{ object_prefix: string }>()
      ).results
    : [];
  const live = new Set(existing.map((x) => x.object_prefix));
  const orphans = page.objects
    .filter(
      (o) =>
        o.uploaded.getTime() < Date.now() - 86_400_000 &&
        !live.has(o.key.split("/").slice(0, 2).join("/")),
    )
    .map((o) => o.key);
  if (orphans.length) await env.MEDIA.delete(orphans);
  await env.DB.prepare(
    "INSERT INTO maintenance_state(key,value) VALUES('r2_cursor',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
  )
    .bind(page.truncated ? page.cursor : "")
    .run();
  return { checked: page.objects.length, removed: orphans.length };
}
