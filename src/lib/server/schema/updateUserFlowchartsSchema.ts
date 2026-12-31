import { z } from 'zod';
import { UserDataUpdateChunkSchema } from '$lib/common/schema/mutateUserDataSchema';

// validation schema for updateUserFlowcharts payload
export const updateUserFlowchartsSchema = z.object({
  updateChunks: z
    .array(UserDataUpdateChunkSchema, {
      error: (iss) =>
        iss.input === undefined
          ? 'Flowchart update chunks array required.'
          : 'Received incorrect type for flowchart update chunks array.'
    })
    .nonempty({
      error: 'Flowchart update chunks array must contain at least one update chunk.'
    })
});
