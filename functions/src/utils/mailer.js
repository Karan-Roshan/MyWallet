import nodemailer from 'nodemailer';

/** "MyWallet <me@gmail.com>" → { name: 'MyWallet', email: 'me@gmail.com' } */
function parseAddress(from) {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from || '');
  return m ? { name: m[1] || 'MyWallet', email: m[2] } : { name: 'MyWallet', email: String(from || '').trim() };
}

/**
 * Sends email through Brevo's HTTPS API. Works on hosts that block SMTP ports (e.g. Render's free plan).
 * Needs BREVO_API_KEY, and MAIL_FROM set to a sender address verified in Brevo.
 */
const brevoMailer = {
  async sendMail({ from, to, subject, text, html }) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender: parseAddress(from), to: [{ email: to }], subject, textContent: text, htmlContent: html }),
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  },
};

let transporter;
/**
 * Picks how login codes are emailed:
 *   MAIL_TRANSPORT=log → print to the terminal (development/testing)
 *   BREVO_API_KEY set   → Brevo over HTTPS
 *   otherwise           → SMTP (e.g. Gmail + App Password)
 */
export function getMailer() {
  if (process.env.MAIL_TRANSPORT === 'log') {
    return { sendMail: async (msg) => { console.log(`[email to ${msg.to}] ${msg.subject}`); return { messageId: 'logged' }; } };
  }
  if (process.env.BREVO_API_KEY) return brevoMailer;
  transporter ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}
