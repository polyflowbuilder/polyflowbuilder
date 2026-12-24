import { flowchartValidationSchemaBase } from '$lib/common/schema/flowchartSchema';
import { z } from 'zod/v3';

export const generatePDFSchema = z.object({
  flowchartId: flowchartValidationSchemaBase.shape.id
});
