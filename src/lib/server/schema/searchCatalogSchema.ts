import { z } from 'zod';
import { catalogSchema } from '$lib/server/schema/common';

export const searchCatalogSchema = z.object({
  catalog: catalogSchema,
  query: z.string({
    error: (iss) =>
      iss.input === undefined ? 'Query field for catalog search is required.' : undefined
  }),
  field: z.enum(['id', 'displayName']).default('displayName')
});

export type CatalogSearchValidFields = z.infer<typeof searchCatalogSchema>['field'];
