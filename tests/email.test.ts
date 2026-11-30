import { describe, expect, it } from "vitest";
import { smtpConfig } from "@/lib/email";

const env = (e: Record<string, string>) => e as unknown as NodeJS.ProcessEnv;

describe("SMTP settings", () => {
  it("is off without a host, so emails are logged instead", () => {
    expect(smtpConfig(env({}))).toBeNull();
  });
  it("defaults to the Google relay style: port 587, STARTTLS required, no login", () => {
    expect(smtpConfig(env({ SMTP_HOST: "smtp-relay.gmail.com" }))).toEqual({
      host: "smtp-relay.gmail.com", port: 587, secure: false, requireTLS: true, name: "flak.it",
      auth: undefined, from: "FLAK.it <hello@flak.it>",
    });
  });
  it("uses TLS from the start on port 465 and a login when given", () => {
    const c = smtpConfig(env({ SMTP_HOST: "smtp.example.com", SMTP_PORT: "465", SMTP_USER: "u", SMTP_PASS: "p", EMAIL_FROM: "Joe <joe@flak.it>", SMTP_HELO_NAME: "mail.flak.it" }));
    expect(c).toMatchObject({ port: 465, secure: true, requireTLS: false, auth: { user: "u", pass: "p" }, from: "Joe <joe@flak.it>", name: "mail.flak.it" });
  });
});
