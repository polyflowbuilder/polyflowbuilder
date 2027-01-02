import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// configuration for the prisma CLI
// prisma application configuration is in #lib/server/db/prisma
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL')
  }
});
