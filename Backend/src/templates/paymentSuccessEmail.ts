// src/templates/paymentSuccessEmail.ts
export const paymentSuccessEmailTemplate = (
  name: string,
  planName: string = "PRO Tier",
) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Successful - Obscura Pro</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; }
    .container { max-width: 580px; margin: 30px auto; background: #ffffff; padding: 35px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
    .header { text-align: center; border-bottom: 1px solid #f0f0f0; padding-bottom: 20px; }
    .logo { color: #8B5CF6; font-size: 26px; font-weight: bold; letter-spacing: -0.5px; }
    .content { margin-top: 25px; color: #374151; font-size: 15px; line-height: 1.6; }
    .badge { background-color: #F3E8FF; color: #7C3AED; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 14px; display: inline-block; margin-bottom: 15px; }
    .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #9CA3AF; border-top: 1px solid #f0f0f0; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">⚡ Obscura Subscription</div>
    </div>
    <div class="content">
      <div class="badge">🎉 Upgraded to ${planName}</div>
      <p>Hello <strong>${name || "Subscriber"}</strong>,</p>
      <p>Thank you for subscribing to <strong>Obscura Pro</strong>!</p>
      <p>Your subscription is now active. You have unlocked unlimited file sharing benefits:</p>
      <ul>
        <li>Up to <strong>2 GB</strong> per file upload</li>
        <li>Share links valid up to <strong>7 Days (168 Hours)</strong></li>
        <li>Up to <strong>25 Active Shares</strong> concurrently</li>
      </ul>
      <p style="font-size: 13px; color: #6B7280;">Thank you for trusting Obscura Zero-Knowledge Encryption.</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} Obscura System. All rights reserved.
    </div>
  </div>
</body>
</html>
`;
