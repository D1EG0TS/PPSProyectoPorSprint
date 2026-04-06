module.exports = {
  apps: [
    {
      name: "exproof-web",
      cwd: "/home/diego-terrazas/monorepo/apps/web",
      script: "pnpm",
      args: "dev",
      interpreter: "none",
      watch: false,
      autorestart: true,
      max_restarts: 10,
      max_memory_restart: "500M",
    },
  ],
};
