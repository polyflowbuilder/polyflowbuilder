import { z } from 'zod';
import { emailSchema } from '$lib/server/schema/common';
import { FEEDBACK_MESSAGE_MAX_LENGTH } from '$lib/common/config/feedbackConfig';

// validation schema for feedback
export const feedbackValidationSchema = z.object({
  subject: z.enum(['General Comment', 'Issue', 'Feature Request', 'Other'], {
    error: (iss) =>
      iss.input === undefined ? 'Subject field is required.' : 'Invalid subject selected.'
  }),
  email: emailSchema.or(z.literal('')),
  feedback: z
    .string({
      error: (iss) => (iss.input === undefined ? 'Feedback text is required.' : undefined)
    })
    .min(1, {
      error: 'Cannot submit empty feedback.'
    })
    .max(FEEDBACK_MESSAGE_MAX_LENGTH, {
      error: `Feedback message too long, ${FEEDBACK_MESSAGE_MAX_LENGTH.toString()} character max.`
    })
});

export type FeedbackData = z.infer<typeof feedbackValidationSchema>;
