import nodemailer from 'nodemailer';

let transporter;
/**
 * Picks how login codes are emailed:
 *   MAIL_TRANSPORT=log → print to the terminal (development/testing)
 *   otherwise           → SMTP (e.g. Gmail + App Password)
 */
export function getMailer() {
  if (process.env.MAIL_TRANSPORT === 'log') {
    return { sendMail: async (msg) => { console.log(`[email to ${msg.to}] ${msg.subject}`); return { messageId: 'logged' }; } };
  }
  transporter ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}
