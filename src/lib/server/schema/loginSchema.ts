import { z } from 'zod';

// validation schema for user login data
export const loginValidationSchema = z.object({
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
  })
});

export type UserLoginData = z.infer<typeof loginValidationSchema>;
