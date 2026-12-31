import { z } from 'zod';
import { catalogSchema } from '$lib/server/schema/common';

// validation schema for api/data/queryAvailablePrograms endpoint
// currently only support the following query types:
// 1. id
// 2. catalog+majorName
const INVALID_QUERY_ERROR = 'Invalid query for available programs.';

// v4 surfaces branch unrecognized_keys issues that v3's errorMap masked; override just those
const overrideExtraKeys = (iss: { code: string }) =>
  iss.code === 'unrecognized_keys' ? INVALID_QUERY_ERROR : undefined;

export const queryAvailableProgramsSchema = z.object({
  query: z.union(
    [
      z.strictObject(
        {
          id: z.uuid({
            error: 'Invalid format for program unique ID.'
          })
        },
        { error: overrideExtraKeys }
      ),
      z.strictObject(
        {
          majorName: z
            .string({
              error: (iss) => (iss.input === undefined ? 'Major name is required.' : undefined)
            })
            .min(1, 'Major name must not be empty.'),
          catalog: catalogSchema
        },
        { error: overrideExtraKeys }
      )
    ],
    { error: () => INVALID_QUERY_ERROR }
  )
});
