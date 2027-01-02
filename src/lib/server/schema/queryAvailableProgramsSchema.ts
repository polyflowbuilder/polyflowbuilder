import { z } from 'zod';
import { catalogSchema } from '#lib/server/schema/common';

// validation schema for api/data/queryAvailablePrograms endpoint
// two query styles, explicitly discriminated by the queryType param:
// 1. byId: id
// 2. byMajor: catalog+majorName
// NOTE: branch object-level errors get a generic message; field errors keep their own
const INVALID_QUERY_ERROR = 'Invalid query for available programs.';

export const queryAvailableProgramsSchema = z.object({
  query: z.discriminatedUnion(
    'queryType',
    [
      z.strictObject(
        {
          queryType: z.literal('byId'),
          id: z.uuid({
            error: (iss) =>
              iss.input === undefined
                ? 'Program unique ID is required.'
                : 'Invalid format for program unique ID.'
          })
        },
        { error: () => INVALID_QUERY_ERROR }
      ),
      z.strictObject(
        {
          queryType: z.literal('byMajor'),
          majorName: z
            .string({
              error: (iss) => (iss.input === undefined ? 'Major name is required.' : undefined)
            })
            .min(1, 'Major name must not be empty.'),
          catalog: catalogSchema
        },
        { error: () => INVALID_QUERY_ERROR }
      )
    ],
    { error: () => INVALID_QUERY_ERROR }
  )
});
