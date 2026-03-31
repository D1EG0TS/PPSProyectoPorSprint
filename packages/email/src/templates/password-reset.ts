export interface PasswordResetData {
  firstName: string;
  appUrl: string;
}

export const passwordResetTemplate = ({
  firstName,
  appUrl,
  token,
}: PasswordResetData & { token: string }) => ({
  subject: "Restablece tu contraseña - ExProof",
  html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Restablece tu contraseña</title>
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
    .warning {
      background-color: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 12px 16px;
      margin: 16px 0;
      border-radius: 4px;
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
    
    <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en ExProof.</p>
    
    <p>Para continuar con el proceso de recuperación, haz clic en el siguiente botón:</p>
    
    <div style="text-align: center;">
      <a href="${appUrl}/forgot-password/reset?token=${token}" class="button">
        Restablecer Contraseña
      </a>
    </div>
    
    <p>Si no puedes hacer clic en el botón, copia y pega este enlace en tu navegador:</p>
    <p class="link">${appUrl}/forgot-password/reset?token=${token}</p>
    
    <div class="warning">
      <strong>⚠️ Importante:</strong>
      <ul style="margin: 8px 0 0 0; padding-left: 20px;">
        <li>Este enlace expirará en 1 hora.</li>
        <li>Si no solicitaste un restablecimiento de contraseña, ignora este email.</li>
        <li>Nadie puede restablecer tu contraseña sin acceso a este email.</li>
      </ul>
    </div>
    
    <p>Si no realizaste esta solicitud, puedes ignorar este email de forma segura. Tu contraseña actual no cambiará hasta que crees una nueva.</p>
    
    <div class="footer">
      <p>Este es un email automático de ExProof.</p>
      <p>&copy; ${new Date().getFullYear()} ExProof. Todos los derechos reservados.</p>
    </div>
  </div>
</body>
</html>
  `,
});
