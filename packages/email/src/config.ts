export const config = {
  resend: {
    apiKey: process.env.RESEND_API_KEY || "",
  },
  email: {
    from: process.env.EMAIL_FROM || "ExProof <noreply@exprooftecmx.com>",
    appName: "ExProof",
    appUrl: process.env.APP_URL || "http://localhost:3000",
    apiUrl: process.env.API_URL || "http://localhost:3001",
  },
};
