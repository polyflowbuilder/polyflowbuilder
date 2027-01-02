import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// configuration for the prisma CLI
// prisma application configuration is in #lib/server/db/prisma
export default defineConfig({
  schema: 'prisma/schema.prisma',
  // conditional so `prisma generate` works without DATABASE_URL (CI lint jobs, fresh clones); db commands still fail explicitly without it
  datasource: process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : undefined
});
