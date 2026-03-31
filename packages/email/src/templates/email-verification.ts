export interface EmailTemplateData {
  firstName: string;
  appUrl: string;
}

export const emailVerificationTemplate = ({
  firstName,
  appUrl,
  token,
}: EmailTemplateData & { token: string }) => ({
  subject: "Verifica tu email - ExProof",
  html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verifica tu email</title>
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
    .button {
      display: inline-block;
      background-color: #2563eb;
      color: #ffffff !important;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 8px;
      font-weight: 600;
      margin: 24px 0;
      text-align: center;
    }
    .button:hover {
      background-color: #1d4ed8;
    }
    .link {
      word-break: break-all;
      font-size: 12px;
      color: #6b7280;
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
    
    <p>Gracias por registrarte en ExProof. Para completar tu registro, por favor verifica tu dirección de email haciendo clic en el siguiente botón:</p>
    
    <div style="text-align: center;">
      <a href="${appUrl}/verify-email?token=${token}" class="button">
        Verificar Email
      </a>
    </div>
    
    <p>Si no puedes hacer clic en el botón, copia y pega este enlace en tu navegador:</p>
    <p class="link">${appUrl}/verify-email?token=${token}</p>
    
    <p>Este enlace expirará en 24 horas.</p>
    
    <p>Si no creaste una cuenta en ExProof, puedes ignorar este email.</p>
    
    <div class="footer">
      <p>Este es un email automático de ExProof.</p>
      <p>&copy; ${new Date().getFullYear()} ExProof. Todos los derechos reservados.</p>
    </div>
  </div>
</body>
</html>
  `,
});
