// src/templates/verificationEmail.ts
export const verificationEmailTemplate = (name: string, url: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email - Obscura</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; }
    .container { max-width: 580px; margin: 30px auto; background: #ffffff; padding: 35px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
    .header { text-align: center; border-bottom: 1px solid #f0f0f0; padding-bottom: 20px; }
    .logo { color: #f2ae70; font-size: 26px; font-weight: bold; letter-spacing: -0.5px; }
    .content { margin-top: 25px; color: #374151; font-size: 15px; line-height: 1.6; }
    .btn-container { text-align: center; margin: 30px 0; }
    .btn { background-color: #f2ae70; color: #ffffff !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block; box-shadow: 0 2px 8px rgba(242, 174, 112, 0.4); }
    .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #9CA3AF; border-top: 1px solid #f0f0f0; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Obscura Security</div>
    </div>
    <div class="content">
      <p>Hello <strong>${name || "User"}</strong>,</p>
      <p>Welcome to <strong>Obscura</strong> — Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links.</p>
      <p>Please confirm your email address by clicking the button below to activate your account:</p>
      <div class="btn-container">
        <a href="${url}" class="btn">Verify Email Address</a>
      </div>
      <p style="font-size: 13px; color: #6B7280;">If you did not sign up for Obscura, you can safely ignore this email.</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} Obscura. All rights reserved.
    </div>
  </div>
</body>
</html>
`;
