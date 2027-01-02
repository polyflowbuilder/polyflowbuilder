// Prisma 7 no longer auto-loads .env, and the client now requires a driver
// adapter, so load env here (before the client is constructed) and wire up
// the mariadb adapter (which is Prisma's adapter for MySQL/MariaDB servers).
// see https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7
import 'dotenv/config';
import { PrismaClient } from '#prisma-generated';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

// typed view of the global used to cache the client across dev hot reloads.
// kept local to this module (instead of an ambient declaration in app.d.ts)
// so this file type-checks even in TS contexts that don't load the SvelteKit
// ambient declarations, e.g. the scripts under api/ and migration/.
const globalForPrisma = globalThis as { prismaClient?: PrismaClient };

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is not set');
}
const adapter = new PrismaMariaDb(databaseUrl);

// init PrismaClient once in dev env so we don't have to worry about
// hot reloading creating new connections and clients
// see https://www.prisma.io/docs/guides/performance-and-optimization/connection-management
const prismaClient =
  process.env.NODE_ENV === 'development'
    ? (globalForPrisma.prismaClient ?? new PrismaClient({ adapter }))
    : new PrismaClient({ adapter });

if (process.env.NODE_ENV === 'development') {
  globalForPrisma.prismaClient = prismaClient;
}

export { prismaClient };
