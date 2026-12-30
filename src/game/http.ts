import { NextResponse } from "next/server";

export function pid(req: Request): string {
  const h = req.headers.get("x-player-id");
  return h && h.length >= 8 ? h : "anon";
}

export function ok(data: Record<string, unknown>) {
  return NextResponse.json({ ok: true, ...data });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}
