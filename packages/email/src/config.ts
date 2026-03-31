export const config = {
  resend: {
    apiKey:
      process.env.RESEND_API_KEY || "re_VmhVn2rA_4jFvr8jtRMRVTDsA11RXtYW3",
  },
  email: {
    from: process.env.EMAIL_FROM || "ExProof <noreply@exproof.com>",
    appName: "ExProof",
    appUrl: process.env.APP_URL || "http://localhost:3000",
    apiUrl: process.env.API_URL || "http://localhost:3001",
  },
};
