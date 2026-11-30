import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const b64u = (v: string | Uint8Array) => {
  const bytes = typeof v === "string" ? new TextEncoder().encode(v) : v;
  let s = ""; for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
function pem(p: string): ArrayBuffer {
  const bin = atob(p.replace("-----BEGIN PRIVATE KEY-----", "").replace("-----END PRIVATE KEY-----", "").replace(/\s/g, ""));
  const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer;
}
async function token(): Promise<{ t: string; email: string }> {
  const raw = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON");
  if (!raw) throw new Error("Google service account is not configured");
  const c = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const input = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64u(JSON.stringify({
    iss: c.client_email, scope: SCOPE, aud: c.token_uri || "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const key = await crypto.subtle.importKey("pkcs8", pem(c.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(input)));
  const r = await fetch(c.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: input + "." + b64u(sig) }) });
  if (!r.ok) throw new Error("Google authorization failed");
  return { t: (await r.json()).access_token, email: c.client_email };
}
async function g(tok: string, url: string, method = "GET", body?: unknown) {
  const r = await fetch(url, { method, headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  if (!r.ok) {
    let m = txt; try { m = JSON.parse(txt).error.message; } catch { /* keep */ }
    throw new Error("Sheets " + r.status + ": " + String(m).slice(0, 160));
  }
  return txt ? JSON.parse(txt) : {};
}
const pht = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 8 * 3600_000);
  return d.toISOString().slice(11, 16);
};
const tabName = (grade: unknown, section: unknown) => ("G" + grade + " " + section).replace(/[\[\]\*\?\/\\:]/g, "").slice(0, 90);

Deno.serve(async (req) => {
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  const sent = req.headers.get("x-cron-secret") || "";
  const { data: cfg } = await admin.from("lsc_telegram_config").select("cron_secret").eq("id", 1).maybeSingle();
  if (!cfg?.cron_secret || sent !== cfg.cron_secret) return json({ error: "Unauthorized" }, 401);
  let body: any = {}; try { body = await req.json(); } catch { /* none */ }
  try {
    const { data: st } = await admin.from("lsc_settings").select("sheets_sync_enabled,sheets_spreadsheet_id").eq("id", 1).single();
    const test = body.action === "test";
    if (!st?.sheets_spreadsheet_id || (!st.sheets_sync_enabled && !test)) return json({ skipped: true });
    const sid = st.sheets_spreadsheet_id as string;
    const today = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
    const { data: ex, error } = await admin.rpc("lsc_sheet_export", { p_date: today });
    if (error) throw new Error(error.message);
    const cutoff = String(ex.late_cutoff || "").slice(0, 5);
    const rows: any[] = ex.rows || [];
    const groups = new Map<string, any[]>();
    for (const r of rows) { const k = tabName(r.grade, r.section); (groups.get(k) || groups.set(k, []).get(k)!).push(r); }
    const names = [...groups.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const { t: tok, email } = await token();
    const base = "https://sheets.googleapis.com/v4/spreadsheets/" + sid;
    let meta: any;
    try { meta = await g(tok, base + "?fields=sheets.properties.title"); }
    catch (e) { throw new Error(String((e as Error).message) + " (share the sheet with " + email + " as Editor)"); }
    const have = new Set((meta.sheets || []).map((s: any) => s.properties.title));
    const need = ["Summary", ...names].filter((n) => !have.has(n));
    if (need.length) await g(tok, base + ":batchUpdate", "POST", { requests: need.map((title) => ({ addSheet: { properties: { title } } })) });
    const stamp = new Date(Date.now() + 8 * 3600_000).toISOString().replace("T", " ").slice(0, 16) + " PHT";
    const data: any[] = []; const summary: any[][] = [["Section", "Total", "Present", "Late", "Absent", "Timed out"]];
    let T = 0, P = 0, L = 0, A = 0, O = 0;
    for (const n of names) {
      const list = groups.get(n)!.sort((a, b) => String(a.full_name).localeCompare(String(b.full_name)));
      const out: any[][] = [["Attendance " + today + " — " + n, "Updated " + stamp], ["Student ID", "Name", "Status", "Time IN", "Time OUT"]];
      let p = 0, l = 0, a = 0, o = 0;
      for (const r of list) {
        const tin = pht(r.in_at), tout = pht(r.out_at);
        let s = "Absent";
        if (tin) { s = cutoff && tin > cutoff ? "Late" : "Present"; }
        if (s === "Absent") a++; else if (s === "Late") l++; else p++;
        if (tout) o++;
        out.push([r.student_id, r.full_name, s, tin, tout]);
      }
      data.push({ range: "'" + n + "'!A1:E" + (out.length + 1), values: out });
      summary.push([n, list.length, p, l, a, o]); T += list.length; P += p; L += l; A += a; O += o;
    }
    summary.push(["ALL", T, P, L, A, O]);
    data.push({ range: "'Summary'!A1:F" + (summary.length + 3), values: [["Attendance " + today, "Updated " + stamp], ...summary] });
    const ranges = data.map((d) => d.range);
    await g(tok, base + "/values:batchClear", "POST", { ranges: ranges.map((r) => r.replace(/\d+$/, "1000")) });
    await g(tok, base + "/values:batchUpdate", "POST", { valueInputOption: "RAW", data });
    const msg = "OK " + stamp + " — " + names.length + " sections, " + T + " students";
    await admin.rpc("lsc_sheets_mark", { p_msg: msg });
    return json({ ok: true, msg });
  } catch (e) {
    const m = "ERROR " + (e as Error).message;
    await admin.rpc("lsc_sheets_mark", { p_msg: m });
    return json({ error: m }, 500);
  }
});
