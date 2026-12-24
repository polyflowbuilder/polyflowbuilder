import { z } from 'zod';
import { emailSchema } from '$lib/server/schema/common';

// validation schema for user registration data
// TODO: add min/max constraints?
export const registerValidationSchema = z
  .object({
    username: z.string({
      error: (iss) => (iss.input === undefined ? 'Username is required.' : undefined)
    }),
    email: emailSchema,
    password: z.string({
      error: (iss) => (iss.input === undefined ? 'Password is required.' : undefined)
    }),
    passwordConfirm: z.string({
      error: (iss) =>
        iss.input === undefined ? 'Password confirmation is required.' : undefined
    })
  })
  .superRefine(({ passwordConfirm, password }, ctx) => {
    if (passwordConfirm !== password) {
      ctx.addIssue({
        code: 'custom',
        message: 'Password and Repeat Password fields must match.',
        path: ['password']
      });
      ctx.addIssue({
        code: 'custom',
        message: 'Password and Repeat Password fields must match.',
        path: ['passwordConfirm']
      });
    }
  });

export type UserRegistrationData = z.infer<typeof registerValidationSchema>;
