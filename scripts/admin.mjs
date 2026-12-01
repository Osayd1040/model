import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { resolve } from "node:path";
const [command, email] = process.argv.slice(2);
if (!["grant", "revoke"].includes(command) || !email)
  throw new Error("Usage: node scripts/admin.mjs grant|revoke VERIFIED_EMAIL");
const db = new Database(
  resolve(process.env.DATA_DIR ?? "../work/local-data", "saifi.sqlite"),
  { fileMustExist: true },
);
try {
  const user = db
    .prepare(
      "SELECT id FROM auth_user WHERE lower(email)=lower(?) AND emailVerified=1",
    )
    .get(email);
  if (!user) throw new Error("A verified local account is required");
  db.transaction(() => {
    db.prepare("INSERT OR IGNORE INTO users VALUES(?,?)").run(
      user.id,
      Date.now(),
    );
    if (command === "grant")
      db.prepare("INSERT OR IGNORE INTO admin_roles VALUES(?,?)").run(
        user.id,
        Date.now(),
      );
    else db.prepare("DELETE FROM admin_roles WHERE user_id=?").run(user.id);
    db.prepare(
      "INSERT INTO admin_audit(id,actor_id,action,profile_id,created_at) VALUES(?,?,?,?,?)",
    ).run(randomUUID(), user.id, `console:${command}`, user.id, Date.now());
  })();
  console.log("Administrator role updated");
} finally {
  db.close();
}
