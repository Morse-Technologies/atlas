// AtlasApi over the Go server (server/api/openapi.yaml). Same origin: Caddy sends /api to the server, so the
// HttpOnly session cookie travels by itself and there is no CORS. Payloads are converted between the wire's
// snake_case and the app's camelCase by wire.ts; contract.ts checks the types against the contract.
import { camelizeKeys, snakeizeKeys } from "./wire";
import type {
  AskEvent, AtlasApi, AuditEvent, Document, DocumentFilter, FolderCheck, GraphEdge, LoginChallenge, Overview, Page, Person, UploadResult,
} from "./types";

const BASE = "/api/v1";
const PAGE_SIZE = 200; // the server's maximum
/** Rows per page of the lists a screen pages through. */
export const LIST_PAGE_SIZE = 50;
const MAX_PAGES = 50; // a list that long means something is wrong; stop instead of looping

/** A non-2xx answer. `status` lets callers tell "not found" from "forbidden"; `message` is the server's title. */
export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

interface Call {
  method?: string;
  body?: unknown;
  form?: FormData;
  key?: string; // Idempotency-Key
  query?: Record<string, string | number | undefined>;
  /** Sign-in calls answer 401 for a wrong password; that is not "your session ended". */
  keepOn401?: boolean;
  accept?: string;
  signal?: AbortSignal;
}

function url(path: string, query: Call["query"] = {}): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") params.set(k, String(v));
  const qs = params.toString();
  return `${BASE}${path}${qs ? `?${qs}` : ""}`;
}

function headers(c: Call): HeadersInit {
  const h: Record<string, string> = { Accept: c.accept ?? "application/json" };
  if (c.body !== undefined) h["Content-Type"] = "application/json";
  if (c.key) h["Idempotency-Key"] = c.key;
  return h;
}

/** Sends one request. Throws ApiError for any non-2xx; a 401 outside sign-in sends the browser to /login. */
async function call(path: string, c: Call = {}): Promise<Response> {
  const res = await fetch(url(path, c.query), {
    method: c.method ?? "GET",
    headers: headers(c),
    body: c.form ?? (c.body === undefined ? undefined : JSON.stringify(snakeizeKeys(c.body))),
    credentials: "same-origin",
    signal: c.signal,
  });
  if (res.ok) return res;
  if (res.status === 401 && !c.keepOn401) signedOut();
  throw new ApiError(res.status, await problemTitle(res));
}

async function problemTitle(res: Response): Promise<string> {
  try {
    const p = (await res.json()) as { title?: string; detail?: string };
    return p.detail || p.title || res.statusText;
  } catch {
    return res.statusText || `HTTP ${res.status}`;
  }
}

function signedOut() {
  if (typeof window === "undefined" || window.location.pathname === "/login") return;
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.replace(`/login?next=${next}`);
}

async function json<T>(path: string, c: Call = {}): Promise<T> {
  const text = await (await call(path, c)).text();
  return (text ? camelizeKeys<T>(JSON.parse(text)) : undefined) as T;
}

/** Reads every page of a list: the server answers one page at a time and names the next in Next-Cursor. */
async function list<T>(path: string, query: Call["query"] = {}): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await call(path, { query: { ...query, limit: PAGE_SIZE, cursor } });
    out.push(...camelizeKeys<T[]>(await res.json()));
    cursor = res.headers.get("Next-Cursor") ?? undefined;
    if (!cursor) return out;
  }
  return out;
}

/** One page of a list: `limit` rows after `cursor`, and the cursor of the next page from Next-Cursor. */
async function page<T>(path: string, query: Call["query"], cursor?: string): Promise<Page<T>> {
  const res = await call(path, { query: { ...query, limit: LIST_PAGE_SIZE, cursor } });
  return { items: camelizeKeys<T[]>(await res.json()), nextCursor: res.headers.get("Next-Cursor") };
}

const versionUrl = (documentId: string, versionId: string, file: "file" | "original") =>
  `${BASE}/documents/${documentId}/versions/${versionId}/${file}`;

/** Gives a document the address of its current PDF (when the viewer can show it) and of its original file. */
const withFile = (d: Document): Document => {
  const versions = d.versions.map((v) => ({ ...v, previewUrl: v.preview ? versionUrl(d.id, v.id, "file") : undefined }));
  const previewUrl = versions.find((v) => v.id === d.currentVersionId)?.previewUrl;
  return { ...d, versions, previewUrl, originalUrl: versionUrl(d.id, d.currentVersionId, "original") };
};

function documentQuery(f: DocumentFilter = {}): Call["query"] {
  return { q: f.q, band: f.band === "all" ? undefined : f.band, status: f.status === "all" ? undefined : f.status, source_id: f.sourceId };
}

function withEveryBand(o: Overview): Overview {
  const sent = o.documents.byBand;
  const byBand = { procedure: sent.procedure ?? 0, manual: sent.manual ?? 0, norm: sent.norm ?? 0, erp: sent.erp ?? 0 };
  return { ...o, documents: { ...o.documents, byBand } };
}

const FRAME_END = "\n\n";
const DATA_PREFIX = "data: ";

/** The text of each server-sent frame, as soon as it is complete. */
async function* framesOf(body: ReadableStream<Uint8Array>): AsyncIterable<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    const frames = (buffer + decoder.decode(read.value, { stream: true })).split(FRAME_END);
    buffer = frames.pop() ?? "";
    yield* frames;
  }
}

/** Server-sent events: one AskEvent per `data:` line; lines starting with ":" are keep-alive pings. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncIterable<AskEvent> {
  let finished = false;
  for await (const frame of framesOf(body)) {
    const event = parseFrame(frame);
    if (!event) continue;
    yield event;
    finished = event.type === "done" || event.type === "error";
  }
  if (!finished) yield { type: "error", message: "The answer stopped before it was complete." };
}

function parseFrame(frame: string): AskEvent | null {
  const data = frame.split("\n").filter((l) => l.startsWith(DATA_PREFIX)).map((l) => l.slice(DATA_PREFIX.length)).join("\n");
  return data ? camelizeKeys<AskEvent>(JSON.parse(data)) : null;
}

async function* ask(question: string, opts: Parameters<AtlasApi["ask"]>[1]): AsyncIterable<AskEvent> {
  const body = { question, conversationId: opts.conversationId };
  const res = await call("/ask", { method: "POST", body, accept: "text/event-stream", signal: opts.signal });
  if (!res.body) throw new ApiError(res.status, "The server sent no answer.");
  yield* readEvents(res.body);
}

const action = (path: string, key?: string) => json<void>(path, { method: "POST", key });

export const httpApi: AtlasApi = {
  setupStatus: () => json("/setup"),
  setup: (input, key) => json("/setup", { method: "POST", body: input, key }),
  login: (email, password) => json<LoginChallenge>("/auth/login", { method: "POST", body: { email, password }, keepOn401: true }),
  verifyLogin: (challengeId, code) => json<void>("/auth/verify", { method: "POST", body: { challengeId, code }, keepOn401: true }),
  logout: () => action("/auth/logout"),
  checkFolder: (path) => json<FolderCheck>("/sources/check", { method: "POST", body: { path } }),
  createSource: (input, key) => json("/sources", { method: "POST", body: input, key }),
  uploadFiles: (files, key) => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    return json<UploadResult>("/uploads", { method: "POST", form, key });
  },
  overview: async () => withEveryBand(await json<Overview>("/stats/overview")),
  ask,
  conversations: () => list("/conversations"),
  conversation: (id) => json(`/conversations/${id}`),
  feedback: (answerId, value, key) => json<void>(`/answers/${answerId}/feedback`, { method: "POST", body: { value }, key }),
  documents: async (filter) => (await list<Document>("/documents", documentQuery(filter))).map(withFile),
  documentsPage: async (filter, cursor) => {
    const { items, nextCursor } = await page<Document>("/documents", documentQuery(filter), cursor);
    return { items: items.map(withFile), nextCursor };
  },
  document: async (id) => withFile(await json<Document>(`/documents/${id}`)),
  catalog: () => json("/catalog"),
  correctMetadata: async (id, patch, key) => withFile(await json<Document>(`/documents/${id}/metadata`, { method: "PATCH", body: patch, key })),
  deleteDocument: (id, key) => json<void>(`/documents/${id}`, { method: "DELETE", key }),
  related: async (id) => (await json<{ document: Document; via: GraphEdge["kind"] }[]>(`/documents/${id}/related`)).map((r) => ({ ...r, document: withFile(r.document) })),
  sources: () => json("/sources"),
  runs: () => list("/ingestion/runs"),
  quarantine: () => list("/ingestion/quarantine"),
  retryQuarantine: (id, key) => action(`/ingestion/quarantine/${id}/retry`, key),
  syncSource: (id, key) => action(`/sources/${id}/sync`, key),
  removeSource: (id, key) => json<void>(`/sources/${id}`, { method: "DELETE", key }),
  setSourcePaused: (id, paused, key) => json(`/sources/${id}`, { method: "PATCH", body: { paused }, key }),
  setSourceAccess: (id, input, key) => json(`/sources/${id}`, { method: "PATCH", body: input, key }),
  alerts: () => list("/alerts"),
  updateAlert: (id, patch, key) => json(`/alerts/${id}`, { method: "PATCH", body: patch, key }),
  decideEdge: (id, status, key) => json<void>(`/graph/edges/${id}`, { method: "PATCH", body: { status }, key }),
  graph: () => json("/graph/neighborhood"),
  audit: () => list("/audit/events"),
  auditPage: (cursor) => page<AuditEvent>("/audit/events", {}, cursor),
  exportAudit: async ({ from, to, format }) => {
    const res = await call("/audit/export", { query: { from, to, format }, accept: "*/*" });
    return { file: await res.blob(), signature: res.headers.get("Atlas-Signature") ?? "", keyId: res.headers.get("Atlas-Signature-Key-Id") ?? "" };
  },
  verifyAudit: () => json("/audit/verify", { method: "POST" }),
  people: () => list("/users"),
  peopleNames: () => list("/people"),
  peoplePage: (cursor) => page<Person>("/users", {}, cursor),
  updateRoles: (id, roles, key) => json(`/users/${id}/roles`, { method: "PATCH", body: { roles }, key }),
  updatePlacement: (id, placement, key) => json(`/users/${id}/placement`, { method: "PATCH", body: placement, key }),
  createUser: (input) => json("/users", { method: "POST", body: input }),
  resetPassword: (id) => json(`/users/${id}/password-reset`, { method: "POST" }),
  resetSecondFactor: (id) => json(`/users/${id}/totp-reset`, { method: "POST" }),
  deleteUser: (id, key) => json<void>(`/users/${id}`, { method: "DELETE", key }),
  deleteMe: (key) => json<void>("/me", { method: "DELETE", key }),
  changePassword: (input, key) => json<void>("/me/password", { method: "PUT", body: input, key }),
  settings: () => json("/settings"),
  updateSettings: (patch, key) => json("/settings", { method: "PATCH", body: patch, key }),
  license: () => json("/system/license"),
  installLicense: (content, key) => json("/system/license", { method: "PUT", body: { content }, key }),
  me: () => json("/me"),
};
