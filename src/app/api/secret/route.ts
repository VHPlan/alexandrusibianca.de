import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { SECRET_FILM_HTML } from "@/lib/secret-film";

const WINDOW_MS = 10 * 60 * 1000; // 10 minute
const MAX_TRIES = 8; // încercări greșite / IP / fereastră
const fails = new Map<string, { n: number; t: number }>();

const norm = (s: string) =>
  String(s || "")
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

const digest = (s: string) => crypto.createHash("sha256").update(s, "utf8").digest();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function matches(input: string): boolean {
  const codes = String(process.env.SECRET_CODE || "")
    .split(",")
    .map(norm)
    .filter(Boolean);
  const given = digest(norm(input));
  let ok = false;
  for (const c of codes) {
    ok = crypto.timingSafeEqual(given, digest(c)) || ok;
  }
  return ok;
}

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function POST(req: NextRequest) {
  if (!process.env.SECRET_CODE) {
    return json(503, { ok: false });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const now = Date.now();
  const rec = fails.get(ip);
  if (rec && now - rec.t > WINDOW_MS) fails.delete(ip);
  const cur = fails.get(ip);
  if (cur && cur.n >= MAX_TRIES) {
    return json(429, { ok: false });
  }

  let body: { code?: unknown } = {};
  try {
    const text = await req.text();
    if (text.length <= 4096 && text.length > 0) {
      body = JSON.parse(text) as { code?: unknown };
    }
  } catch {
    body = {};
  }

  const code = typeof body?.code === "string" ? body.code.slice(0, 64) : "";

  if (!code || !matches(code)) {
    const r = fails.get(ip) || { n: 0, t: now };
    r.n += 1;
    fails.set(ip, r);
    await sleep(450 + Math.random() * 300);
    return json(401, { ok: false });
  }

  fails.delete(ip);
  return json(200, { ok: true, html: SECRET_FILM_HTML });
}
