import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "private, no-store",
};
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
let cachedDriveToken: { value: string; expiresAt: number } | null = null;

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
function jsonResponse(obj: unknown) {
  return new Response(JSON.stringify(obj), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
function toBase64Url(value: string | Uint8Array): string {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/=/g, "").replaceAll("+", "-").replaceAll("/", "_");
}
function pemToBytes(pem: string): ArrayBuffer {
  const normalized = pem;
  const body = normalized.replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "").replace(/\s/g, "");
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
async function getGoogleAccessToken() {
  if (cachedDriveToken && cachedDriveToken.expiresAt > Date.now() + 60_000) return cachedDriveToken.value;
  const raw = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON");
  if (!raw) throw new Error("Google Drive is not configured");
  const credentials = JSON.parse(raw);
  if (!credentials.client_email || !credentials.private_key) throw new Error("Incomplete service account");
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = toBase64Url(JSON.stringify({
    iss: credentials.client_email,
    scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: credentials.token_uri || "https://oauth2.googleapis.com/token",
    iat: now, exp: now + 3600,
  }));
  const input = header + "." + claims;
  const key = await crypto.subtle.importKey(
    "pkcs8", pemToBytes(credentials.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(input));
  const tokenResponse = await fetch(credentials.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: input + "." + toBase64Url(new Uint8Array(signature)),
    }),
  });
  if (!tokenResponse.ok) throw new Error("Google service account authorization failed");
  const tokenData = await tokenResponse.json();
  cachedDriveToken = { value: tokenData.access_token, expiresAt: Date.now() + Number(tokenData.expires_in || 3600) * 1000 };
  return cachedDriveToken.value;
}
const IMG_EXT = /\.(jpe?g|png|webp|gif|bmp|tiff?|heic|heif|avif|jfif|jpe|jp2|svg|ico|raw|dng|cr2|nef|arw)$/i;
// Any file whose name starts with the Student ID (next char must not be another digit); any image format, or no extension.
function matchesId(f: any, id: string) {
  const n = String(f.name || "").trim().toLowerCase();
  if (!n.startsWith(id)) return false;
  const rest = n.slice(id.length);
  if (/^[0-9]/.test(rest)) return false;
  const mime = String(f.mimeType || "");
  if (mime.startsWith("application/vnd.google-apps")) return false;
  if (mime.startsWith("image/")) return true;
  if (IMG_EXT.test(n)) return true;
  if (!/\.[a-z0-9]{1,6}$/i.test(rest)) return true;
  return mime === "application/octet-stream" || mime === "";
}
function sniff(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}
// Speed: warm per-instance caches (file lookups + final photo bytes). Auth is always checked before anything is served.
const SMALL = 350 * 1024;           // originals up to this size are used as-is; bigger ones use a small Drive thumbnail
const fileCache = new Map<string, { list: any[]; t: number }>();
const photoCache = new Map<string, { bytes: ArrayBuffer; mime: string; t: number }>();
const smallCache = new Map<string, { bytes: ArrayBuffer; mime: string; t: number }>();
const FILE_TTL = 30 * 60_000, PHOTO_TTL = 60 * 60_000;
function trim(m: Map<string, any>, max: number) { while (m.size > max) m.delete(m.keys().next().value as string); }


// Lists one Drive folder (all pages) and returns the set of student ids that have a matching photo file; also warms fileCache.
async function scanFolder(token: string, folder: string, ids: string[]): Promise<Set<string>> {
  const found = new Set<string>();
  let files: any[] = [], pageToken = "";
  for (let i = 0; i < 6; i++) {
    const lu = new URL("https://www.googleapis.com/drive/v3/files");
    const q: Record<string, string> = {
      q: "'" + folder + "' in parents and trashed = false", pageSize: "1000",
      fields: "nextPageToken,files(id,name,mimeType,size,thumbnailLink)", supportsAllDrives: "true", includeItemsFromAllDrives: "true",
    };
    if (pageToken) q.pageToken = pageToken;
    lu.search = new URLSearchParams(q).toString();
    const lr = await fetch(lu, { headers: { Authorization: "Bearer " + token } });
    if (!lr.ok) throw new Error("Google Drive list failed");
    const d = await lr.json();
    files = files.concat(d.files || []);
    pageToken = d.nextPageToken || "";
    if (!pageToken) break;
  }
  for (const id of ids) {
    const list = files.filter((f) => matchesId(f, id));
    list.sort((x, y) => (String(x.mimeType || "").startsWith("image/") ? 0 : 1) - (String(y.mimeType || "").startsWith("image/") ? 0 : 1));
    if (list.length) { found.add(id); fileCache.set(folder + ":" + id, { list, t: Date.now() }); }
  }
  trim(fileCache, 1500);
  return found;
}

async function findDrivePhoto(token: string, folderId: string, studentId: string) {
  const key = folderId + ":" + studentId, hit = fileCache.get(key);
  if (hit && Date.now() - hit.t < FILE_TTL) return hit.list;
  const url = new URL("https://www.googleapis.com/drive/v3/files");
  url.search = new URLSearchParams({
    q: "'" + folderId + "' in parents and trashed = false and name contains '" + studentId + "'",
    pageSize: "30", orderBy: "modifiedTime desc", fields: "files(id,name,mimeType,size,thumbnailLink)",
    supportsAllDrives: "true", includeItemsFromAllDrives: "true",
  }).toString();
  const response = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  if (!response.ok) throw new Error("Google Drive search failed");
  const data = await response.json();
  const list = (data.files || []).filter((f: any) => matchesId(f, studentId));
  const rank = (f: any) => (String(f.mimeType || "").startsWith("image/") ? 0 : 1);
  list.sort((a: any, b: any) => rank(a) - rank(b));
  if (list.length) { fileCache.set(key, { list, t: Date.now() }); trim(fileCache, 800); }
  return list;
}
async function thumb(token: string, file: any, px = 640) {
  if (!file.thumbnailLink) return null;
  const t = String(file.thumbnailLink).replace(/=s\d+$/, "") + "=s" + px;
  const r = await fetch(t, { headers: { Authorization: "Bearer " + token } });
  if (!r.ok) return null;
  const mime = r.headers.get("Content-Type")?.split(";")[0] || "image/jpeg";
  const bytes = await r.arrayBuffer();
  return /^image\//.test(mime) && bytes.byteLength ? { bytes, mime } : null;
}
async function original(token: string, file: any) {
  const d = new URL("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file.id));
  d.searchParams.set("alt", "media"); d.searchParams.set("supportsAllDrives", "true");
  const r = await fetch(d, { headers: { Authorization: "Bearer " + token } });
  if (!r.ok) return null;
  const bytes = await r.arrayBuffer();
  const mime = sniff(new Uint8Array(bytes));
  return mime && bytes.byteLength && bytes.byteLength <= MAX_PHOTO_BYTES ? { bytes, mime } : null;
}
async function loadDrivePhoto(token: string, file: any) {
  const size = Number(file.size || 0);
  if (size > SMALL) { const t = await thumb(token, file); if (t) return t; }   // big file: small thumbnail is much faster
  if (!size || size <= MAX_PHOTO_BYTES) { const o = await original(token, file); if (o) return o; }
  return await thumb(token, file);                                              // e.g. HEIC
}
async function findAndLoad(token: string, folderId: string, studentId: string, small = false) {
  for (const f of await findDrivePhoto(token, folderId, studentId)) {
    if (small) { const t = await thumb(token, f, 160); if (t) return t; }   // avatar size: a few KB
    const img = await loadDrivePhoto(token, f);
    if (img) return img;
  }
  return null;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonError("Method not allowed", 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return jsonError("Sign in required", 401);
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !serviceRole) return jsonError("Photo service is not configured", 503);

  try {
    let body: { student_id?: string; action?: string; small?: boolean };
    try { body = await request.json(); } catch { return jsonError("Invalid request", 400); }
    const roster = body.action === "roster";
    const studentId = String(body.student_id || "").trim();
    if (!roster && body.action !== "photo_status" && !/^[0-9]{7,12}$/.test(studentId)) return jsonError("Invalid Student ID", 400);

    const caller = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const admin = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } });
    if (body.action === "photo_status") {
      // Officials only: which active students have a photo file in their class's Drive folder.
      const [u, tok] = await Promise.all([
        caller.auth.getUser(),
        getGoogleAccessToken().then((v) => ({ v }), (e) => ({ e })),
      ]);
      if (u.error || !u.data.user) return jsonError("Sign in required", 401);
      const { data: role } = await admin.from("lsc_staff_roles").select("role").eq("user_id", u.data.user.id).maybeSingle();
      if (role?.role !== "official") return jsonError("LSC Official access required", 403);
      if ("e" in tok) throw (tok as any).e;
      const [stu, cls] = await Promise.all([
        admin.from("lsc_students").select("student_id,class_id").eq("active", true).limit(3000),
        admin.from("lsc_classes").select("id,photo_folder_id").limit(500),
      ]);
      const folderOf = new Map<string, string>();
      (cls.data || []).forEach((c: any) => { const f = String(c.photo_folder_id || "").trim(); if (/^[A-Za-z0-9_-]{10,}$/.test(f)) folderOf.set(c.id, f); });
      const byFolder = new Map<string, string[]>();
      const noFolder: string[] = [];
      (stu.data || []).forEach((r: any) => {
        const f = folderOf.get(r.class_id);
        if (!f) { noFolder.push(String(r.student_id)); return; }
        (byFolder.get(f) || byFolder.set(f, []).get(f)!).push(String(r.student_id));
      });
      const have: string[] = [], missing: string[] = [], unknown: string[] = [];
      const entries = [...byFolder.entries()];
      let n = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (n < entries.length) {
          const [folder, ids] = entries[n++];
          try {
            const found = await scanFolder((tok as any).v, folder, ids);
            ids.forEach((id) => (found.has(id) ? have : missing).push(id));
          } catch (_) { unknown.push(...ids); }
        }
      }));
      return jsonResponse({ have, missing, unknown, no_folder: noFolder });
    }
    if (roster) {
      // Warm-up for the kiosk: one Drive listing per class fills the file cache, and the ids tell the client what to preload.
      const [u, acc, tok] = await Promise.all([
        caller.auth.getUser(), caller.rpc("lsc_attendance_access"),
        getGoogleAccessToken().then((v) => ({ v }), (e) => ({ e })),
      ]);
      if (u.error || !u.data.user) return jsonError("Sign in required", 401);
      if (acc.error || acc.data?.authorized !== true) return jsonError("Not authorized", 403);
      if (acc.data.scope !== "assigned_class" || !acc.data.class_id) return jsonResponse({ ids: [] });
      const [stu, cls] = await Promise.all([
        admin.from("lsc_students").select("student_id").eq("class_id", acc.data.class_id).eq("active", true).limit(200),
        admin.from("lsc_classes").select("photo_folder_id").eq("id", acc.data.class_id).maybeSingle(),
      ]);
      const ids: string[] = (stu.data || []).map((r: any) => String(r.student_id));
      const folder = String(cls.data?.photo_folder_id || "").trim();
      if (!("e" in tok) && /^[A-Za-z0-9_-]{10,}$/.test(folder) && ids.length) {
        try {
          await scanFolder((tok as any).v, folder, ids);
        } catch (_) { /* warm-up only */ }
      }
      return jsonResponse({ ids });
    }
    // All independent lookups run at the same time instead of one after another.
    const [userRes, accessRes, studentRes, tokenRes] = await Promise.all([
      caller.auth.getUser(),
      caller.rpc("lsc_attendance_access"),
      admin.from("lsc_students").select("id, student_id, class_id, active, lsc_classes(photo_folder_id)")
        .eq("student_id", studentId).eq("active", true).maybeSingle(),
      getGoogleAccessToken().then((v) => ({ v }), (e) => ({ e })),
    ]);
    if (userRes.error || !userRes.data.user) return jsonError("Sign in required", 401);
    const access = accessRes.data;
    if (accessRes.error || access?.authorized !== true) return jsonError("Not authorized", 403);
    const student: any = studentRes.data;
    if (studentRes.error || !student) return jsonError("Student photo not found", 404);
    if (access.scope !== "whole_school" &&
        (access.scope !== "assigned_class" || access.class_id !== student.class_id)) {
      return jsonError("Student is outside your authorized class", 403);
    }
    const cls = Array.isArray(student.lsc_classes) ? student.lsc_classes[0] : student.lsc_classes;
    const folderId = String(cls?.photo_folder_id || "").trim();
    if (!/^[A-Za-z0-9_-]{10,}$/.test(folderId)) return jsonError("Photo folder not configured", 404);

    const small = body.small === true;
    const cache = small ? smallCache : photoCache;
    const cached = cache.get(studentId);
    let img: { bytes: ArrayBuffer; mime: string } | null = null;
    if (cached && Date.now() - cached.t < PHOTO_TTL) img = cached;
    else {
      if ("e" in tokenRes) throw (tokenRes as any).e;
      img = await findAndLoad((tokenRes as any).v, folderId, studentId, small);
      if (img) { cache.set(studentId, { ...img, t: Date.now() }); trim(cache, small ? 900 : 120); }
    }
    if (!img) return jsonError("Student photo not found", 404);
    return new Response(img.bytes, {
      status: 200,
      headers: {
        ...corsHeaders, "Content-Type": img.mime, "Content-Length": String(img.bytes.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Student photo request failed:", (error as Error)?.message || "Unknown error");
    return jsonError("Photo service is temporarily unavailable", 502);
  }
});
