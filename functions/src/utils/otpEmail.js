/** The login-code email: plain text + a simple, clean HTML version. */
export function otpEmail(code) {
  const subject = `${code} is your MyWallet code`;
  const text = `Your MyWallet login code is ${code}.\n\nIt expires in 10 minutes. If you didn't ask for this code, you can ignore this email.`;
  const html = `<!doctype html><html><body style="margin:0;background:#f5f3ff;font-family:Arial,Helvetica,sans-serif;color:#0b1020">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #e0dcf5">
      <tr><td style="font-size:22px;font-weight:bold;color:#4f46e5">MyWallet</td></tr>
      <tr><td style="padding-top:18px;font-size:16px">Here’s your one-time login code:</td></tr>
      <tr><td style="padding:18px 0"><div style="font-size:34px;letter-spacing:10px;font-weight:bold;text-align:center;background:#eef2ff;border-radius:14px;padding:16px 0;color:#312e81">${code}</div></td></tr>
      <tr><td style="font-size:14px;color:#4b5068">It expires in <b>10 minutes</b>. Don’t share it with anyone.</td></tr>
      <tr><td style="padding-top:18px;font-size:12px;color:#8a90a6">If you didn’t ask for this code, you can safely ignore this email.</td></tr>
    </table>
  </td></tr></table></body></html>`;
  return { subject, text, html };
}
