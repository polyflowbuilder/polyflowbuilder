import crypto from 'crypto';
import { Prisma } from '#prisma-generated';
import { initLogger } from '#lib/common/config/loggerConfig';
import { prismaClient } from '#lib/server/db/prisma';
import { isForeignKeyViolationOnField } from '#lib/server/util/prismaErrorUtil';
import type { User } from '#prisma-generated';
import type { TokenType } from '#prisma-generated';

const logger = initLogger('DB/Token');

function createToken() {
  return crypto.randomBytes(64).toString('base64');
}

export async function upsertToken(
  email: string,
  type: TokenType,
  expiry: Date
): Promise<string | null> {
  try {
    const token = createToken();
    const { token: upsertToken } = await prismaClient.token.upsert({
      create: {
        email,
        token,
        type,
        expiresUTC: expiry
      },
      update: {
        expiresUTC: expiry
      },
      where: {
        email_type: {
          email,
          type
        }
      },
      select: {
        token: true
      }
    });
    logger.info(type, 'token upserted for', email);
    return upsertToken;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      isForeignKeyViolationOnField(error, 'email')
    ) {
      logger.info('attempted to create a token for a nonexistent user, abort');

      return null;
    } else {
      // make sure loggers catch this error if it's one we're not expecting
      throw error;
    }
  }
}

export async function validateToken(
  email: string,
  token: string,
  type: TokenType
): Promise<boolean> {
  const res = await prismaClient.token.findFirst({
    where: {
      email,
      token,
      type
    },
    select: {
      expiresUTC: true
    }
  });

  if (!res) {
    logger.info(type, 'token for', email, 'is invalid as it does not exist');
    return false;
  }

  if (res.expiresUTC.getTime() < Date.now()) {
    logger.info(type, 'token for', email, 'has expired');
    return false;
  }

  logger.info(type, 'token for', email, 'is valid');
  return true;
}

export async function clearTokensByEmail(
  email: string,
  type: TokenType,
  client = prismaClient
): Promise<void> {
  await client.token.deleteMany({
    where: {
      email,
      type
    }
  });
  logger.info(type, 'tokens expired for', email);
}

export async function getValidTokenUser(token: string, type: TokenType): Promise<User | null> {
  const res = await prismaClient.token.findFirst({
    where: {
      token,
      type
    },
    select: {
      expiresUTC: true,
      user: true
    }
  });

  if (!res || res.expiresUTC.getTime() < Date.now()) {
    return null;
  }

  return res.user;
}
