// Outgoing email over SMTP. Defaults suit the Google Workspace SMTP relay with IP allowlisting
// (no username or password; the server's public IP must be on the relay's allowlist).
// Without SMTP_HOST, emails are logged to the server console instead of sent.
import nodemailer, { type Transporter } from "nodemailer";

export interface Email {
  to: string;
  subject: string;
  text: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean; // true = TLS from the start (port 465); false = STARTTLS upgrade (587/25)
  requireTLS: boolean;
  name: string; // EHLO hostname; Google's relay rejects "localhost"
  auth?: { user: string; pass: string };
  from: string;
}

/** Read SMTP settings from env. Returns null when email sending isn't configured. Exported for tests. */
export function smtpConfig(env: NodeJS.ProcessEnv = process.env): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(env.SMTP_PORT ?? 587);
  const secure = env.SMTP_SECURE ? env.SMTP_SECURE === "1" || env.SMTP_SECURE === "true" : port === 465;
  const user = env.SMTP_USER?.trim();
  return {
    host,
    port: Number.isFinite(port) ? port : 587,
    secure,
    requireTLS: !secure, // never send sign-in links over an unencrypted connection
    name: env.SMTP_HELO_NAME?.trim() || "flak.it",
    auth: user ? { user, pass: env.SMTP_PASS ?? "" } : undefined,
    from: env.EMAIL_FROM?.trim() || "FLAK.it <hello@flak.it>",
  };
}

export function emailConfigured(): boolean {
  return smtpConfig() !== null;
}

let transporter: Transporter | null = null;

export async function sendEmail(email: Email): Promise<void> {
  const config = smtpConfig();
  if (!config) {
    console.info(`[email:dev] to=${email.to} subject="${email.subject}"\n${email.text}`);
    return;
  }
  transporter ??= nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: config.requireTLS,
    name: config.name,
    auth: config.auth,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
  });
  await transporter.sendMail({ from: config.from, to: email.to, subject: email.subject, text: email.text });
}
