import { Resend } from "resend";
import { config } from "./config";
import { emailVerificationTemplate } from "./templates/email-verification";
import { passwordResetTemplate } from "./templates/password-reset";
import { welcomeTemplate } from "./templates/welcome";
import { registrationCodeTemplate } from "./templates/registration-code";

const resend = config.resend.apiKey ? new Resend(config.resend.apiKey) : null;

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({
  to,
  subject,
  html,
}: SendEmailOptions): Promise<{ success: boolean; error?: string }> {
  if (!resend) {
    console.log(`[EMAIL MOCK] To: ${to} | Subject: ${subject}`);
    return { success: true };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: config.email.from,
      to,
      subject,
      html,
    });

    if (error) {
      console.error("[EMAIL ERROR]", error);
      return { success: false, error: error.message };
    }

    if (process.env.NODE_ENV === "development") {
      console.log(
        `[EMAIL SENT] To: ${to} | Subject: ${subject} | ID: ${data?.id}`,
      );
    }

    return { success: true };
  } catch (err) {
    console.error("[EMAIL ERROR]", err);
    return { success: false, error: "Error al enviar email" };
  }
}

export async function sendEmailVerification(
  to: string,
  firstName: string,
  token: string,
): Promise<{ success: boolean; error?: string }> {
  const template = emailVerificationTemplate({
    firstName,
    appUrl: config.email.appUrl,
    token,
  });

  return sendEmail({ to, ...template });
}

export async function sendPasswordReset(
  to: string,
  firstName: string,
  token: string,
): Promise<{ success: boolean; error?: string }> {
  const template = passwordResetTemplate({
    firstName,
    appUrl: config.email.appUrl,
    token,
  });

  return sendEmail({ to, ...template });
}

export async function sendWelcome(
  to: string,
  firstName: string,
): Promise<{ success: boolean; error?: string }> {
  const template = welcomeTemplate({
    firstName,
    appUrl: config.email.appUrl,
  });

  return sendEmail({ to, ...template });
}

export async function sendRegistrationCode(
  to: string,
  firstName: string,
  code: string,
  expiresMinutes: number = 15,
): Promise<{ success: boolean; error?: string }> {
  const template = registrationCodeTemplate({
    firstName,
    code,
    expiresMinutes,
  });

  return sendEmail({ to, ...template });
}
