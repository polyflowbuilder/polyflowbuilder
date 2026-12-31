// schema for user-level flowchart types
import { z } from 'zod';
import {
  FLOW_NAME_MAX_LENGTH,
  FLOW_PROGRAMS_MAX_COUNT,
  FLOW_NOTES_MAX_LENGTH,
  CUSTOM_COURSE_NAME_MAX_LENGTH,
  CUSTOM_COURSE_DISPLAY_NAME_MAX_LENGTH,
  CUSTOM_COURSE_DESC_MAX_LENGTH
} from '$lib/common/config/flowDataConfig';

// validation schema for user-level flowchart

// data version that this schema conforms to
export const dataModelVersion = 7;

const md5HashRegExp = /^[a-f0-9]{32}$/i;
const colorRegExp = /#[0-9A-F]{6}\b/;

// allow non-integers due to quarter <-> semester unit conversion
// 1 semester unit = 1.5 quarter units
export const unitSchema = z
  .string({
    error: (iss) => (iss.input === undefined ? 'Unit count is required.' : undefined)
  })
  .min(1, 'Unit count must not be empty.')
  .refine(
    (unitTotal) => {
      if (unitTotal.includes('-')) {
        const parts = unitTotal.split('-').map((part) => Number(part));
        return !isNaN(parts[0]) && !isNaN(parts[1]) && parts[1] > parts[0];
      }
      return !isNaN(Number(unitTotal));
    },
    { error: (iss) => `Unit total is invalid, have ${iss.input as string}` }
  );

export const courseSchema = z
  .object(
    {
      id: z.union([z.string().min(1, 'Course ID must not be empty.'), z.null()], {
        error: (iss) => {
          if (iss.input === undefined) {
            return 'Course ID field is required.';
          }
          if (typeof iss.input !== 'string') {
            return 'Course ID must either be a nonempty string or null.';
          }
          // defer to default for empty strings
          return undefined;
        }
      }),
      color: z
        .string({
          error: (iss) => (iss.input === undefined ? 'Course card color is required.' : undefined)
        })
        .refine((color) => colorRegExp.test(color), {
          error: (iss) => `Course card color invalid, received ${iss.input as string}.`
        }),
      customId: z
        .string()
        .refine((customId) => customId.length <= CUSTOM_COURSE_NAME_MAX_LENGTH, {
          error: (iss) =>
            `Course custom ID too long, length ${(iss.input as string).length.toString()}/${CUSTOM_COURSE_NAME_MAX_LENGTH.toString()} characters.`
        })
        .optional(),
      customDisplayName: z
        .string()
        .refine(
          (customDisplayName) => customDisplayName.length <= CUSTOM_COURSE_DISPLAY_NAME_MAX_LENGTH,
          {
            error: (iss) =>
              `Course custom display name too long, length ${(iss.input as string).length.toString()}/${CUSTOM_COURSE_DISPLAY_NAME_MAX_LENGTH.toString()} characters.`
          }
        )
        .optional(),
      customUnits: unitSchema.optional(),
      customDesc: z
        .string()
        .refine((customNote) => customNote.length <= CUSTOM_COURSE_DESC_MAX_LENGTH, {
          error: (iss) =>
            `Course custom description name too long, length ${(iss.input as string).length.toString()}/${CUSTOM_COURSE_DESC_MAX_LENGTH.toString()} characters.`
        })
        .optional(),
      // if missing, then course is associated with first program in flowchart
      programIdIndex: z.number().int().nonnegative().optional()
    },
    {
      error: (iss) => (iss.input === undefined ? 'Course information required.' : undefined)
    }
  )
  .superRefine(({ id, customId, customDisplayName, customDesc }, ctx) => {
    if (id === null && !customId) {
      ctx.addIssue({
        code: 'custom',
        message: 'Course customId was undefined when standard Id was null.',
        path: ['id']
      });
      ctx.addIssue({
        code: 'custom',
        message: 'Course customId was undefined when standard Id was null.',
        path: ['customId']
      });
    }

    if (customId === undefined && !!customDisplayName) {
      ctx.addIssue({
        code: 'custom',
        message: 'Course custom display name defined for non-custom course.',
        path: ['customDisplayName']
      });
    }

    if (customId === undefined && !!customDesc) {
      ctx.addIssue({
        code: 'custom',
        message: 'Course custom description defined for non-custom course.',
        path: ['customDisplayName']
      });
    }
  });

export const flowchartTermDataSchema = z.object(
  {
    tIndex: z
      .number({
        error: (iss) => (iss.input === undefined ? 'Term index is required.' : undefined)
      })
      .int('Term index must be an integer.')
      .min(-1, 'Flowchart term index too small.'),
    tUnits: unitSchema,
    courses: z.array(courseSchema, {
      error: (iss) =>
        iss.input === undefined ? 'Array for courses in term is required.' : undefined
    })
  },
  {
    error: (iss) => (iss.input === undefined ? 'Flowchart term data is required.' : undefined)
  }
);

// mirrors the DB schema as closely as possible
// base schema with no refinements
// so we can extract shape in other places
export const flowchartValidationSchemaBase = z.object(
  {
    id: z.uuid({
      error: (iss) =>
        iss.input === undefined
          ? 'Flowchart unique ID is required.'
          : 'Invalid format for flowchart unique ID.'
    }),
    ownerId: z.uuid({
      error: (iss) =>
        iss.input === undefined
          ? 'Owner unique ID is required.'
          : 'Invalid format for owner unique ID.'
    }),
    name: z
      .string({
        error: (iss) => (iss.input === undefined ? 'Flowchart name is required.' : undefined)
      })
      .min(1, 'Flowchart name cannot be blank.')
      .refine((name) => name.length <= FLOW_NAME_MAX_LENGTH, {
        error: (iss) =>
          `Flowchart name too long, length ${(iss.input as string).length.toString()}/${FLOW_NAME_MAX_LENGTH.toString()} characters.`
      }),
    // TODO: runtime checks for valid program IDs?
    // already have constraints in DB
    programId: z
      .array(
        z.uuid({
          error: 'Invalid format for flowchart program ID.'
        }),
        {
          error: (iss) =>
            iss.input === undefined ? 'Flowchart program ID is required.' : undefined
        }
      )
      // these two refinements are to have runtime length checks instead of static time
      .refine(
        (programId) => programId.length > 0,
        'At least one program ID is required per flowchart.'
      )
      .refine((programId) => programId.length <= FLOW_PROGRAMS_MAX_COUNT, {
        error: (iss) =>
          `Too many program IDs in this flowchart, have ${(iss.input as string[]).length.toString()}/${FLOW_PROGRAMS_MAX_COUNT.toString()} program IDs.`
      }),
    // TODO: runtime checks for startYear?
    // already have constraints in DB
    startYear: z
      .string({
        error: (iss) => (iss.input === undefined ? 'Flowchart start year is required.' : undefined)
      })
      .length(4, 'Flowchart start year needs 4 characters.')
      .refine((str) => parseInt(str), 'Flowchart start year must be a valid number.'),
    unitTotal: unitSchema,
    notes: z
      .string({
        error: (iss) => (iss.input === undefined ? 'Flowchart notes field is required.' : undefined)
      })
      .refine((notes) => notes.length <= FLOW_NOTES_MAX_LENGTH, {
        error: (iss) =>
          `Flowchart notes too long, length ${(iss.input as string).length.toString()}/${FLOW_NOTES_MAX_LENGTH.toString()} characters.`
      }),
    termData: z.array(flowchartTermDataSchema, {
      error: (iss) =>
        iss.input === undefined ? 'Array for terms in flowchart is required.' : undefined
    }),
    version: z
      .number({
        error: (iss) => (iss.input === undefined ? 'Flowchart version is required.' : undefined)
      })
      .int('Flowchart version must be an integer.')
      .positive('Flowchart version must be a positive integer.'),
    hash: z
      .string({
        error: (iss) => (iss.input === undefined ? 'Hash is required.' : undefined)
      })
      .refine(
        (hash) => {
          // MD5 [flowMetadataHash].[flowContentHash]
          const parts = hash.split('.');
          return md5HashRegExp.test(parts[0]) && md5HashRegExp.test(parts[1]);
        },
        { error: (iss) => `Hash is invalid, have ${iss.input as string}.` }
      ),
    validationData: z
      .object(
        {},
        {
          error: (iss) => (iss.input === undefined ? 'TODO: ADD VALIDATION DATA SCHEMA' : undefined)
        }
      )
      .optional(),
    publishedId: z.union(
      [z.uuid({ error: 'Invalid unique ID for flowchart published ID.' }), z.null()],
      {
        error: (iss) => {
          if (iss.input === undefined) {
            return 'Flowchart published ID field is required.';
          }
          if (typeof iss.input !== 'string') {
            return 'Flowchart published ID field must either be a string UUID or null.';
          }
          // defer to branch errors for invalid uuid strings
          return undefined;
        }
      }
    ),
    importedId: z.union(
      [z.uuid({ error: 'Invalid unique ID for flowchart imported ID.' }), z.null()],
      {
        error: (iss) => {
          if (iss.input === undefined) {
            return 'Flowchart imported ID field is required.';
          }
          if (typeof iss.input !== 'string') {
            return 'Flowchart imported ID field must either be a string UUID or null.';
          }
          // defer to branch errors for invalid uuid strings
          return undefined;
        }
      }
    ),
    lastUpdatedUTC: z.date({
      error: (iss) =>
        iss.input === undefined ? 'Flowchart last updated UTC time is required.' : undefined
    })
  },
  {
    error: (iss) => (iss.input === undefined ? 'Flowchart data is required.' : undefined)
  }
);

// base + extra refinements on base
export const flowchartValidationSchema = flowchartValidationSchemaBase.superRefine(
  ({ termData }, ctx) => {
    // NOTE: removed programId null checks interspersed w/ valid IDs
    // bc programIds can ONLY be strings - this was getting mixed up with the
    // type for the Flowchart on the backend w/ Prisma, NOT this flowchart schema,
    // which is the frontend, non-DB representation

    // verify creditBin term present
    if (!termData.find((term) => term.tIndex === -1)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Term data missing required credit bin tIndex.',
        path: ['termData']
      });
    }
  }
);

// schema types
export type Unit = z.infer<typeof unitSchema>;
export type Course = z.infer<typeof courseSchema>;
export type Term = z.infer<typeof flowchartTermDataSchema>;
export type Flowchart = z.infer<typeof flowchartValidationSchema>;
