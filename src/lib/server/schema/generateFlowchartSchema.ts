import { z } from 'zod';
import { startYearSchema } from '#lib/server/schema/common';
import { FLOW_NAME_MAX_LENGTH } from '#lib/common/config/flowDataConfig';

// validation schema for generate flowchart payload
export const generateFlowchartSchema = z.object({
  ownerId: z.uuid({
    error: (iss) =>
      iss.input === undefined
        ? 'Owner unique ID is required.'
        : 'Owner unique ID format is invalid.'
  }),
  name: z
    .string({
      error: (iss) => (iss.input === undefined ? 'Flowchart name is required.' : undefined)
    })
    .min(1, {
      error: 'Flowchart name must not be blank.'
    })
    .max(FLOW_NAME_MAX_LENGTH, {
      error: `Flowchart name too long, max length is ${FLOW_NAME_MAX_LENGTH.toString()} characters.`
    }),
  startYear: startYearSchema,
  // encoded as comma-separated values in single string due to search param string requirements
  programIds: z
    .array(
      z.uuid({
        error: 'Invalid format for program unique ID(s).'
      }),
      {
        error: (iss) => (iss.input === undefined ? 'Program Id(s) required.' : undefined)
      }
    )
    .nonempty('At least one program id must be present.')
    .refine(
      (arr) => new Set(arr).size === arr.length,
      'Cannot have duplicate program ids in flowchart.'
    ),
  removeGECourses: z.boolean().default(false),
  generateCourseCache: z.boolean().default(true)
});

export type GenerateFlowchartData = z.infer<typeof generateFlowchartSchema>;
