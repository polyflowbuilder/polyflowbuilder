import { z } from 'zod';
import { flowchartValidationSchemaBase } from '$lib/common/schema/flowchartSchema';

export const generatePDFSchema = z.object({
  flowchartId: flowchartValidationSchemaBase.shape.id
});
