import { defineEnvVars } from '@sveltejs/kit/env';

// Public env vars inlined into client code at build time. Kit 3 replaced the
// implicit `$env/static/public` module with explicit declarations here.
// Server-side vars (DATABASE_URL, DOMAIN, email creds, ...) are still loaded
// at runtime by the custom dotenv loader in #lib/server/config/envConfig.
export const variables = defineEnvVars({
  PUBLIC_PFB_DISCORD_LINK: { public: true, static: true },
  PUBLIC_PFB_GITHUB_LINK: { public: true, static: true },
  PUBLIC_PFB_ANALYTICS_ID: { public: true, static: true }
});
