import { cache } from "@/lib/db";
import { viewer } from "@/lib/auth";
export async function GET(req: Request) {
  if (!cache || !(await viewer())) return new Response(null, { status: 204 });
  const sub = cache.duplicate();
  const stream = new ReadableStream({
    start(c) {
      const send = (s: string) =>
        c.enqueue(new TextEncoder().encode(s + "\n\n"));
      const timer = setInterval(() => send(": ping"), 15000);
      sub.on("message", () => send("data: refresh"));
      void sub.subscribe("edu");
      req.signal.addEventListener(
        "abort",
        () => {
          clearInterval(timer);
          sub.disconnect();
          c.close();
        },
        { once: true },
      );
      send(": connected");
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
