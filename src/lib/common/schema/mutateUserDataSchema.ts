import { z } from 'zod';
import { courseSchema } from '$lib/common/schema/flowchartSchema';
import { flowchartTermDataSchema } from '$lib/common/schema/flowchartSchema';
import { flowchartValidationSchema } from '$lib/common/schema/flowchartSchema';
import { UserDataUpdateChunkTERM_MODCourseDataFrom, UserDataUpdateChunkType } from '$lib/types';

const positionSchema = z
  .number({
    error: (iss) => (iss.input === undefined ? 'Position field is required.' : undefined)
  })
  .nonnegative({
    error: 'Position field must not be negative.'
  });

const flowListChangeOrderEntrySchema = z.object(
  {
    id: z.uuid({
      error: (iss) =>
        iss.input === undefined
          ? 'ID for order entry is required.'
          : 'ID for order entry must be a UUID.'
    }),
    pos: positionSchema
  },
  {
    error: (iss) => (iss.input === undefined ? 'Order entry is required.' : undefined)
  }
);

const flowListChangeOrderFieldSchema = z
  .array(flowListChangeOrderEntrySchema, {
    error: (iss) => (iss.input === undefined ? 'Order field for update chunk required.' : undefined)
  })
  .nonempty({
    error: 'Order array must not be empty.'
  });

// validation schemas for user data mutation types
const flowListChangeUpdateChunkSchema = z.object({
  type: z.literal(UserDataUpdateChunkType.FLOW_LIST_CHANGE, {
    error: (iss) =>
      iss.input === undefined
        ? 'Incorrect type field for FLOW_LIST_CHANGE update chunk.'
        : undefined
  }),
  data: z.object(
    {
      order: flowListChangeOrderFieldSchema
    },
    {
      error: (iss) =>
        iss.input === undefined ? 'Data field for update chunk required.' : undefined
    }
  )
});

const flowUpsertAllUpdateChunkSchema = z.object({
  type: z.literal(UserDataUpdateChunkType.FLOW_UPSERT_ALL, {
    error: (iss) =>
      iss.input === undefined ? 'Incorrect type field for FLOW_UPSERT_ALL update chunk.' : undefined
  }),
  data: z.object(
    {
      flowchart: flowchartValidationSchema,
      pos: positionSchema
    },
    {
      error: (iss) =>
        iss.input === undefined ? 'Data field for update chunk required.' : undefined
    }
  )
});

const flowDeleteUpdateChunkSchema = z.object({
  type: z.literal(UserDataUpdateChunkType.FLOW_DELETE, {
    error: (iss) =>
      iss.input === undefined ? 'Incorrect type field for FLOW_DELETE update chunk.' : undefined
  }),
  data: z.object(
    {
      id: z.uuid({
        error: (iss) =>
          iss.input === undefined
            ? 'ID field for FLOW_DELETE update chunk required.'
            : 'ID field for FLOW_DELETE update chunk must be a UUID.'
      })
    },
    {
      error: (iss) =>
        iss.input === undefined ? 'Data field for update chunk required.' : undefined
    }
  )
});

const termModUpdateCourseFromExistingSchema = z.object({
  from: z.literal(UserDataUpdateChunkTERM_MODCourseDataFrom.EXISTING, {
    error: (iss) =>
      iss.input === undefined
        ? 'Incorrect type for from field for existing FLOW_TERM_MOD from fragment.'
        : undefined
  }),
  data: z.object({
    tIndex: flowchartTermDataSchema.shape.tIndex,
    cIndex: z
      .number({
        error: (iss) => (iss.input === undefined ? 'Course index is required.' : undefined)
      })
      .int({
        error: 'Course index must be an integer.'
      })
      .nonnegative({
        error: 'Course index must not be negative.'
      })
  })
});

const termModUpdateCourseFromNewSchema = z.object({
  from: z.literal(UserDataUpdateChunkTERM_MODCourseDataFrom.NEW, {
    error: (iss) =>
      iss.input === undefined
        ? 'Incorrect type for from field for new FLOW_TERM_MOD from fragment.'
        : undefined
  }),
  data: courseSchema
});

const termModUpdateTermDataEntrySchema = z.discriminatedUnion(
  'from',
  [termModUpdateCourseFromExistingSchema, termModUpdateCourseFromNewSchema],
  {
    error: () => 'Incorrect type for from field in FLOW_TERM_MOD update chunk termData entry.'
  }
);

const termModUpdateTermDataFieldSchema = z.array(termModUpdateTermDataEntrySchema, {
  error: (iss) =>
    iss.input === undefined ? 'Term data field required for FLOW_TERM_MOD update chunk.' : undefined
});

const termModUpdateChunkSchema = z.object({
  type: z.literal(UserDataUpdateChunkType.FLOW_TERM_MOD, {
    error: (iss) =>
      iss.input === undefined ? 'Incorrect type field for FLOW_TERM_MOD update chunk.' : undefined
  }),
  data: z.object(
    {
      id: z.uuid({
        error: (iss) =>
          iss.input === undefined
            ? 'ID field for FLOW_TERM_MOD update chunk required.'
            : 'ID field for FLOW_TERM_MOD update chunk must be a UUID.'
      }),
      tIndex: flowchartTermDataSchema.shape.tIndex,
      termData: termModUpdateTermDataFieldSchema
    },
    {
      error: (iss) =>
        iss.input === undefined ? 'Data field for update chunk required.' : undefined
    }
  )
});

const addTermsUpdateChunkSchema = z.object({
  type: z.literal(UserDataUpdateChunkType.FLOW_TERMS_ADD, {
    error: (iss) =>
      iss.input === undefined ? 'Incorrect type field for FLOW_TERMS_ADD update chunk.' : undefined
  }),
  data: z.object({
    id: z.uuid({
      error: (iss) =>
        iss.input === undefined
          ? 'ID field for FLOW_TERMS_ADD update chunk required.'
          : 'ID field for FLOW_TERMS_ADD update chunk must be a UUID.'
    }),
    tIndexes: z.array(flowchartTermDataSchema.shape.tIndex, {
      error: (iss) =>
        iss.input === undefined
          ? 'tIndexes field is required for FLOW_TERMS_ADD update chunk.'
          : undefined
    })
  })
});

const deleteTermsUpdateChunkSchema = z.object({
  type: z.literal(UserDataUpdateChunkType.FLOW_TERMS_DELETE, {
    error: (iss) =>
      iss.input === undefined
        ? 'Incorrect type field for FLOW_TERMS_DELETE update chunk.'
        : undefined
  }),
  data: z.object({
    id: z.uuid({
      error: (iss) =>
        iss.input === undefined
          ? 'ID field for FLOW_TERMS_DELETE update chunk required.'
          : 'ID field for FLOW_TERMS_DELETE update chunk must be a UUID.'
    }),
    tIndexes: z.array(flowchartTermDataSchema.shape.tIndex, {
      error: (iss) =>
        iss.input === undefined
          ? 'tIndexes field is required for FLOW_TERMS_DELETE update chunk.'
          : undefined
    })
  })
});

export const UserDataUpdateChunkSchema = z.discriminatedUnion('type', [
  flowListChangeUpdateChunkSchema,
  flowUpsertAllUpdateChunkSchema,
  flowDeleteUpdateChunkSchema,
  termModUpdateChunkSchema,
  addTermsUpdateChunkSchema,
  deleteTermsUpdateChunkSchema
]);

export type FlowListChangeOrderField = z.infer<typeof flowListChangeOrderFieldSchema>;
export type FlowListChangeOrderEntry = z.infer<typeof flowListChangeOrderEntrySchema>;

export type TermModChangeTermDataField = z.infer<typeof termModUpdateTermDataFieldSchema>;
export type TermModChangeTermDataEntry = z.infer<typeof termModUpdateTermDataEntrySchema>;

export type UserDataUpdateChunk = z.infer<typeof UserDataUpdateChunkSchema>;
