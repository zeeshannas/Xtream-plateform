import "./env";
import nodemailer from "nodemailer";

export const BRAND_NAME = "Extreme Forge";

// Same look as the app's verification-code email: dark card, lime accents.
const LIME = "#C8FF2E";
const BG = "#141414";
const CARD = "#1B1B1B";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// MAIL_DISABLED=1 builds the message but sends nothing (local testing).
const transporter =
  process.env.MAIL_DISABLED === "1"
    ? nodemailer.createTransport({ jsonTransport: true })
    : nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
      });

const from = () =>
  `"${process.env.SMTP_FROM_NAME ?? BRAND_NAME}" <${process.env.SMTP_FROM_EMAIL ?? "support@extremeforge.app"}>`;

// Input-style box: tap/long-press selects the whole value so it can be copied in one go.
const field = (label, value) => `
    <tr><td style="padding:16px 28px 0;">
      <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#8d8d8d;padding-bottom:8px;font-weight:700;">${esc(label)}</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0F0F0F;border:1px solid #2e3a12;border-radius:12px;"><tr>
        <td style="padding:15px 16px;font-family:'SF Mono','Courier New',monospace;font-size:16px;font-weight:700;color:#ffffff;word-break:break-all;-webkit-user-select:all;user-select:all;">${esc(value)}</td>
        <td width="1" style="padding:0 12px 0 0;white-space:nowrap;"><span style="display:inline-block;background:${LIME};color:#141414;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:800;letter-spacing:.6px;padding:6px 10px;border-radius:8px;">COPY</span></td>
      </tr></table>
    </td></tr>`;

export function renderAthleteWelcome({ athleteName, coachName, email, password, inviteCode }) {
  const year = new Date().getFullYear();
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:0;background:#000000;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#000000;"><tr><td align="center" style="padding:24px 14px;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:440px;background:${BG};border:1px solid #262626;border-radius:20px;font-family:Arial,Helvetica,sans-serif;color:#ffffff;overflow:hidden;">
    <tr><td style="height:4px;background:${LIME};font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr><td align="center" style="padding:30px 24px 0;">
      <table role="presentation" cellspacing="0" cellpadding="0"><tr>
        <td style="width:38px;height:38px;background:${LIME};border-radius:10px;text-align:center;font-size:21px;font-weight:800;color:#141414;line-height:38px;">X</td>
        <td style="padding-left:10px;font-size:21px;font-weight:700;color:#ffffff;">${esc(BRAND_NAME)}</td>
      </tr></table>
    </td></tr>
    <tr><td align="center" style="padding:26px 24px 0;"><span style="display:inline-block;background:#222a0d;color:${LIME};font-size:12px;font-weight:700;padding:6px 14px;border-radius:999px;">WELCOME TO THE TEAM</span></td></tr>
    <tr><td align="center" style="padding:16px 28px 0;font-size:26px;line-height:32px;font-weight:700;color:#ffffff;">Hi ${esc(athleteName)}, your account is ready</td></tr>
    <tr><td align="center" style="padding:12px 32px 4px;font-size:14px;line-height:22px;color:#b9b9b9;">
      Coach <b style="color:#ffffff;">${esc(coachName)}</b> added you to their team. Open the app and sign in with the details below.
    </td></tr>
    ${field("Email", email)}
    ${field("Password", password)}
    ${field("Coach code", inviteCode)}
    <tr><td align="center" style="padding:6px 28px 0;font-size:11px;color:#7d7d7d;">Tap a box to select it, then copy.</td></tr>
    <tr><td style="padding:22px 28px 0;"><div style="background:#1b1b1b;border:1px solid #2a2a2a;border-radius:12px;padding:14px 16px;font-size:12px;line-height:19px;color:#c9c9c9;">
      You are already on ${esc(coachName)}'s team. If the app asks for a coach code, enter the one above. Keep these details private and change your password after you sign in.
    </div></td></tr>
    <tr><td align="center" style="padding:24px 24px 28px;font-size:10px;color:#7d7d7d;">Copyright &copy; ${year} ${esc(BRAND_NAME)}. All Rights Reserved</td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = `Hi ${athleteName},\n\nCoach ${coachName} added you to their team on ${BRAND_NAME}. Open the app and sign in with:\n\nEmail: ${email}\nPassword: ${password}\nCoach code: ${inviteCode}\n\nYou are already on ${coachName}'s team. If the app asks for a coach code, enter the one above. Keep these details private and change your password after you sign in.\n\n${BRAND_NAME}`;
  return { html, text };
}

// Resolves to true when the mail was handed to the SMTP server, false if it failed.
export async function sendAthleteWelcome(details) {
  try {
    const { html, text } = renderAthleteWelcome(details);
    await transporter.sendMail({
      from: from(),
      to: details.email,
      subject: `Your ${BRAND_NAME} account is ready`,
      html,
      text,
    });
    return true;
  } catch (e) {
    console.warn(`welcome email to ${details.email} failed:`, e.message);
    return false;
  }
}
