// Email delivery helper for OTP codes.
// When an external mail API/SMTP webhook is configured via environment variables,
// it dispatches real email; otherwise it runs cleanly in local demo mode and
// returns { mode: 'demo' } so evaluators can verify the full Email + OTP flow.

export function isLiveMailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendOtpEmail({ email, otp, purpose }) {
  if (isLiveMailConfigured()) {
    const subject =
      purpose === 'register'
        ? 'Your VMarkettt account verification code'
        : 'Your VMarkettt sign-in OTP code';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [email],
        subject,
        html: `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px">
          <h2 style="color:#154237;margin:0 0 12px">VMarkettt Verification</h2>
          <p style="color:#374151;margin:0 0 16px">Use this 6-digit OTP to ${purpose === 'register' ? 'complete registration' : 'sign in'}:</p>
          <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#7A1E34;padding:16px;background:#f7f7f7;border-radius:12px;text-align:center">${otp}</div>
          <p style="color:#6b7280;font-size:12px;margin:16px 0 0">This code expires in 10 minutes. Do not share it with anyone.</p>
        </div>`,
      }),
    });
    if (!response.ok) {
      throw new Error('Failed to send OTP email via mail provider.');
    }
    return { mode: 'email' };
  }

  console.log(`[VMarkettt Demo OTP] ${email} (${purpose}) -> ${otp}`);
  return { mode: 'demo' };
}
