import { z } from 'zod';
import { emailSchema } from '#lib/server/schema/common';

// validation schema for forgot password
export const forgotPasswordSchema = z.object({
  email: emailSchema
});

export type ForgotPasswordData = z.infer<typeof forgotPasswordSchema>;
