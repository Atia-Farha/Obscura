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
  <title>Payment Successful - Obscura Subscription</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; }
    .container { max-width: 580px; margin: 30px auto; background: #ffffff; padding: 35px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
    .header { text-align: center; border-bottom: 1px solid #f0f0f0; padding-bottom: 20px; }
    .logo { color: #f2ae70; font-size: 26px; font-weight: bold; letter-spacing: -0.5px; }
    .content { margin-top: 25px; color: #374151; font-size: 15px; line-height: 1.6; }
    .badge { background-color: #fef4ea; color: #d97706; border: 1px solid #f2ae70; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 14px; display: inline-block; margin-bottom: 15px; }
    .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #9CA3AF; border-top: 1px solid #f0f0f0; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Obscura Subscription</div>
    </div>
    <div class="content">
      <div class="badge">Upgraded to ${planName}</div>
      <p>Hello <strong>${name || "Subscriber"}</strong>,</p>
      <p>Thank you for subscribing to <strong>Obscura ${planName}</strong>!</p>
      <p>Your subscription is now active. You have unlocked all the benefits of Obscura's ${planName} Plan.</p>
      <p style="font-size: 13px; color: #6B7280;">Thank you for trusting Obscura Zero-Knowledge Encryption.</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} Obscura. All rights reserved.
    </div>
  </div>
</body>
</html>
`;
