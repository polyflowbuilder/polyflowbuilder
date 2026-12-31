import { z } from 'zod';
import { catalogSchema } from '$lib/server/schema/common';

export const queryAvailableMajorsSchema = z.object(
  {
    query: z.object({
      catalog: catalogSchema
    })
  },
  {
    error: (iss) => (iss.input === undefined ? 'Query field is required.' : undefined)
  }
);
