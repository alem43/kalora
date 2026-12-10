/**
 * Sends one email through Resend's HTTP API. Configure with RESEND_API_KEY and
 * EMAIL_FROM. Resend's shared sender (onboarding@resend.dev) only delivers to
 * the Resend account's own address; any other recipient needs a verified domain.
 */
export async function sendEmail(message: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY is not set; "${message.subject}" was not sent`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {Authorization: `Bearer ${key}`, "Content-Type": "application/json"},
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Kalora <onboarding@resend.dev>",
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${await res.text()}`);
  return true;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export function passwordResetEmail(link: string, userName: string) {
  const name = escapeHtml(userName);
  const href = escapeHtml(link);
  return {
    subject: "Reset your Kalora password",
    text: `Hi ${userName},\n\nOpen this link to choose a new password. It works once and expires in 30 minutes:\n${link}\n\nIf you didn't ask for this, ignore this email. Your password stays the same.\n\nKalora`,
    html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#1d2a1f;max-width:480px">
<p>Hi ${name},</p>
<p>Open this link to choose a new password. It works once and expires in 30 minutes.</p>
<p><a href="${href}" style="display:inline-block;background:#1d2a1f;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">Choose a new password</a></p>
<p style="color:#5b665d;font-size:14px">If you didn't ask for this, ignore this email. Your password stays the same.</p>
</div>`,
  };
}
