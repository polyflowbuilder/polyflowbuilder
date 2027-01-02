// CRUD operations regarding user data
import argon2 from 'argon2';
import { initLogger } from '#lib/common/config/loggerConfig';
import { prismaClient } from '#lib/server/db/prisma';
import type { Prisma, User } from '#prisma-generated';

const logger = initLogger('DB/User');

export async function createUser(registerData: {
  username: string;
  email: string;
  password: string;
}): Promise<string | null> {
  const user = await prismaClient.user.findUnique({
    where: {
      email: registerData.email
    }
  });

  if (user) {
    logger.info('New user attempted to register with existing email');
    return null;
  } else {
    const newUser = await prismaClient.user.create({
      data: {
        username: registerData.username,
        password: await argon2.hash(registerData.password, { type: argon2.argon2id }),
        email: registerData.email
      }
    });

    logger.info(`User with email [${registerData.email}] successfully added to master database`);
    return newUser.id;
  }
}

export async function getUserByEmail(email: string): Promise<User | null> {
  // TODO: reconsider cache

  const user = await prismaClient.user.findUnique({
    where: {
      email
    }
  });

  return user;
}

export async function updateUser(email: string, data: Prisma.UserUpdateInput): Promise<void> {
  await prismaClient.user.update({
    where: {
      email
    },
    data
  });
}

export async function deleteUser(email: string): Promise<void> {
  // deleteMany bc idempotent
  await prismaClient.user.deleteMany({
    where: {
      email
    }
  });

  logger.info(`User with email [${email}] successfully deleted from master database`);
}
