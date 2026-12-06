import { NextResponse } from "next/server";
import { ZodError } from "zod";

export const ok = (data: unknown = { ok: true }, init?: ResponseInit) => NextResponse.json(data, init);
export const fail = (message: string, status = 400, extra?: Record<string, unknown>) =>
  NextResponse.json({ error: message, ...extra }, { status });

export async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export function zodMessage(err: ZodError) {
  return err.issues[0]?.message ?? "Please check the details and try again.";
}

/** Same-origin check for cookie-authenticated POST/PATCH/DELETE routes. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser or same-origin GET-style fetch
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).origin === new URL(process.env.NEXT_PUBLIC_APP_URL ?? req.url).origin;
  } catch {
    return false;
  }
}
