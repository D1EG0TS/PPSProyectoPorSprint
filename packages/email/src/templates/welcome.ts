export interface WelcomeData {
  firstName: string;
  appUrl: string;
}

export const welcomeTemplate = ({ firstName, appUrl }: WelcomeData) => ({
  subject: "Bienvenido a ExProof",
  html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenido a ExProof</title>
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
    .success-badge {
      display: inline-flex;
      align-items: center;
      background-color: #d1fae5;
      color: #059669;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 16px;
    }
    .success-badge svg {
      width: 14px;
      height: 14px;
      margin-right: 4px;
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
    .features {
      margin: 24px 0;
    }
    .feature {
      display: flex;
      align-items: flex-start;
      margin-bottom: 16px;
    }
    .feature-icon {
      flex-shrink: 0;
      width: 40px;
      height: 40px;
      background-color: #eff6ff;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 12px;
    }
    .feature-icon svg {
      width: 20px;
      height: 20px;
      color: #2563eb;
    }
    .feature-content h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: #111827;
    }
    .feature-content p {
      margin: 4px 0 0 0;
      font-size: 13px;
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
    
    <h1>¡Bienvenido/a, ${firstName}! 🎉</h1>
    
    <div class="success-badge">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      Cuenta creada exitosamente
    </div>
    
    <p>Tu cuenta ha sido creada correctamente. Ahora puedes acceder a ExProof y comenzar a gestionar tu empresa de manera eficiente.</p>
    
    <div class="features">
      <div class="feature">
        <div class="feature-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        </div>
        <div class="feature-content">
          <h3>Gestión de Usuarios</h3>
          <p>Administra usuarios y permisos de forma granular.</p>
        </div>
      </div>
      
      <div class="feature">
        <div class="feature-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
        </div>
        <div class="feature-content">
          <h3>Seguridad Avanzada</h3>
          <p>Protección con autenticación de dos factores (2FA).</p>
        </div>
      </div>
      
      <div class="feature">
        <div class="feature-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="3" y1="9" x2="21" y2="9"></line>
            <line x1="9" y1="21" x2="9" y2="9"></line>
          </svg>
        </div>
        <div class="feature-content">
          <h3>Dashboard Intuitivo</h3>
          <p>Visualiza métricas y datos en tiempo real.</p>
        </div>
      </div>
    </div>
    
    <div style="text-align: center;">
      <a href="${appUrl}/dashboard" class="button">
        Ir al Dashboard
      </a>
    </div>
    
    <p>Si tienes alguna pregunta, no dudes en contactar a nuestro equipo de soporte.</p>
    
    <div class="footer">
      <p>Este es un email automático de ExProof.</p>
      <p>&copy; ${new Date().getFullYear()} ExProof. Todos los derechos reservados.</p>
    </div>
  </div>
</body>
</html>
  `,
});
