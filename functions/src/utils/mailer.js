import nodemailer from 'nodemailer';

let transporter;
/** MAIL_TRANSPORT=log prints emails to the terminal instead of sending them (for development/testing). */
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
