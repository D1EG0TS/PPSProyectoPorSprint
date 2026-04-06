export interface RegistrationCodeTemplateData {
  firstName: string;
  code: string;
  expiresMinutes: number;
}

export const registrationCodeTemplate = ({
  firstName,
  code,
  expiresMinutes,
}: RegistrationCodeTemplateData) => ({
  subject: "Tu código de verificación - ExProof",
  html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Código de verificación</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f9fafb;
    }
    .container {
      background-color: #ffffff;
      border-radius: 12px;
      padding: 40px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 32px;
    }
    .logo {
      font-size: 24px;
      font-weight: 700;
      color: #2563eb;
    }
    h1 {
      font-size: 20px;
      font-weight: 600;
      margin: 0 0 16px 0;
      color: #111827;
    }
    p {
      margin: 0 0 16px 0;
      color: #4b5563;
    }
    .code-box {
      background-color: #f3f4f6;
      border: 2px dashed #d1d5db;
      border-radius: 8px;
      padding: 24px;
      text-align: center;
      margin: 24px 0;
    }
    .code {
      font-size: 36px;
      font-weight: 700;
      letter-spacing: 8px;
      color: #111827;
      font-family: 'Courier New', monospace;
    }
    .warning {
      background-color: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 12px 16px;
      margin: 16px 0;
      font-size: 14px;
      color: #92400e;
    }
    .footer {
      margin-top: 32px;
      padding-top: 24px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      font-size: 12px;
      color: #9ca3af;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">ExProof</div>
    </div>
    
    <h1>Hola ${firstName},</h1>
    
    <p>Has solicitado registrarte en ExProof. Utiliza el siguiente código de verificación para completar tu registro:</p>
    
    <div class="code-box">
      <div class="code">${code}</div>
    </div>
    
    <div class="warning">
      ⚠️ Este código expirará en ${expiresMinutes} minutos. No compartas este código con nadie.
    </div>
    
    <p>Si no solicitaste este código, puedes ignorar este email. Tu cuenta no será creada hasta que completes la verificación.</p>
    
    <div class="footer">
      <p>Este es un email automático de ExProof.</p>
      <p>&copy; ${new Date().getFullYear()} ExProof. Todos los derechos reservados.</p>
    </div>
  </div>
</body>
</html>
  `,
});
