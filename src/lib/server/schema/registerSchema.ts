import { z } from 'zod';

// validation schema for user registration data
// TODO: add min/max constraints?
export const registerValidationSchema = z
  .object({
    username: z.string({
      error: (iss) => (iss.input === undefined ? 'Username is required.' : undefined)
    }),
    email: z.email({
      error: (iss) => {
        if (iss.input === undefined) {
          return 'Email address is required.';
        }
        if (iss.code === 'invalid_format') {
          return 'Email address must be valid.';
        }
        // defer to Zod's default message (e.g. for non-string inputs)
        return undefined;
      }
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

export type UserRegistrationData = z.infer<typeof registerValidationSchema>;
