import { z } from 'zod/v3';
import { catalogSchema } from '$lib/server/schema/common';

export const queryAvailableMajorsSchema = z.object(
  {
    query: z.object({
      catalog: catalogSchema
    })
  },
  {
    required_error: 'Query field is required.'
  }
);
