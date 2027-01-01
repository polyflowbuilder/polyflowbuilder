import { z } from 'zod';
import { emailSchema } from '#lib/server/schema/common';

// validation schema for user login data
export const loginValidationSchema = z.object({
  email: emailSchema,
  password: z.string({
    error: (iss) => (iss.input === undefined ? 'Password is required.' : undefined)
  })
});

export type UserLoginData = z.infer<typeof loginValidationSchema>;
