import { resolve } from "node:path";
import { SqlDatabase } from "../api/storage";
const db = new SqlDatabase(resolve(process.env.DATA_DIR ?? "../work/local-data", "saifi.sqlite"));
try { db.migrate(); } finally { db.close(); }
