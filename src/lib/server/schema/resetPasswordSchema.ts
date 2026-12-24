import { z } from 'zod';
import { emailSchema } from '$lib/server/schema/common';

// validation schema for reset password
export const resetPasswordSchema = z
  .object({
    resetEmail: emailSchema,
    resetToken: z.string({
      error: (iss) => (iss.input === undefined ? 'Token is required.' : undefined)
    }),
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

export type ResetPasswordData = z.infer<typeof resetPasswordSchema>;
