// notify-owner: emails the owner when someone uses the website contact form
// or a tenant sends a message in the portal.
//
// Called by a database trigger with only { source, id }. It never trusts anything else
// in the request: the email's contents come from claim_owner_notification(), which
// returns a row once, only if it is real and recent. So calling this URL directly
// can't send fake or repeat emails.
//
// Secrets used (set in Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY — already set up for the old send-contact-email function.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const OWNER_EMAIL = "intimer.e@gmail.com"; // the email shown on the website
const SITE = "https://intime.rentals";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOPICS: Record<string, string> = {
  availability: "Whether a home is available",
  waitlist: "Getting on the list for the next opening",
  resident: "Already lives in one of your homes",
  other: "Something else",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Subject lines can't carry line breaks, and are kept short.
const oneLine = (v: unknown) => String(v ?? "").replace(/[\r\n]+/g, " ").slice(0, 80);

async function rpc(fn: string, args: Record<string, unknown>) {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn} failed: ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function buildEmail(d: Record<string, string>) {
  const when = new Date(d.created_at).toLocaleString("en-US", {
    timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 16px 4px 0;color:#888;vertical-align:top">${label}</td><td style="padding:4px 0">${value}</td></tr>`;
  const body = d.message
    ? `<div style="margin-top:16px;padding:14px 16px;background:#f6f2ec;border-radius:8px;white-space:pre-wrap">${esc(d.message)}</div>`
    : "";

  if (d.kind === "contact") {
    const who = d.name || d.email;
    return {
      subject: `New website inquiry from ${oneLine(who)}`,
      reply_to: d.email,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;max-width:560px">
        <h2 style="font-weight:normal;margin:0 0 12px">New message from the website</h2>
        <table>${row("Name", esc(d.name || "(not given)"))}${row("Email", `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`)}${row("Asking about", esc(TOPICS[d.topic] ?? d.topic))}${row("Sent", esc(when))}</table>
        ${body}
        <p style="margin-top:20px">Reply to this email to answer them directly.<br>
        All messages: <a href="${SITE}/admin/inquiries">${SITE}/admin/inquiries</a></p></div>`,
    };
  }

  return {
    subject: `New message from ${oneLine(d.name)}`,
    reply_to: undefined,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;max-width:560px">
      <h2 style="font-weight:normal;margin:0 0 12px">A resident sent you a message</h2>
      <table>${row("From", esc(d.name))}${d.unit ? row("Home", esc(d.unit)) : ""}${row("Sent", esc(when))}</table>
      ${body}
      <p style="margin-top:20px">Reply in the portal so it stays in their message history:<br>
      <a href="${SITE}/login">${SITE}/login</a></p></div>`,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let payload: { source?: string; id?: string };
  try { payload = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const { source, id } = payload;
  if ((source !== "contact" && source !== "message") || typeof id !== "string" || !UUID_RE.test(id)) {
    return json({ error: "Bad request" }, 400);
  }

  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return json({ ok: false, reason: "email not configured" }, 500);

  const details = await rpc("claim_owner_notification", { p_source: source, p_id: id });
  if (!details) return json({ ok: false, reason: "nothing to send" }); // unknown, old, or already sent

  const email = buildEmail(details);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "In Time Realty <onboarding@resend.dev>",
      to: [OWNER_EMAIL],
      subject: email.subject,
      html: email.html,
      ...(email.reply_to ? { reply_to: email.reply_to } : {}),
    }),
  });

  if (!res.ok) {
    console.error("Resend error", res.status, await res.text());
    await rpc("release_owner_notification", { p_source: source, p_id: id }).catch(() => {});
    return json({ ok: false, reason: "send failed" }, 502);
  }
  return json({ ok: true });
});
