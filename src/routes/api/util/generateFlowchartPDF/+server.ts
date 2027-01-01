import { z } from 'zod';
import { json } from '@sveltejs/kit';
import { initLogger } from '$lib/common/config/loggerConfig';
import { getUserFlowcharts } from '$lib/server/db/flowchart';
import { generatePDFSchema } from '$lib/server/schema/generatePDFSchema';
import { generateCourseCacheFlowcharts } from '$lib/server/util/courseCacheUtil';
import { extractPDFDataFromFlowchart, generatePDF } from '$lib/server/util/generatePDF';
import type { ProgramCache } from '$lib/types';
import type { RequestHandler } from '@sveltejs/kit';

const logger = initLogger('APIRouteHandler (/api/util/generateFlowchartPDF)');

export const GET: RequestHandler = async ({ locals, url }) => {
  try {
    // ensure request is authenticated
    if (!locals.session) {
      return json(
        {
          message: 'Generate flowchart PDF request must be authenticated.'
        },
        {
          status: 401
        }
      );
    }

    // validation
    const data = Object.fromEntries(url.searchParams);
    const parseResults = generatePDFSchema.safeParse({
      ...data
    });
    if (parseResults.success) {
      // get and validate that we have a flowchart to generate a PDF from
      const userFlowchartData = await getUserFlowcharts(
        locals.session.id,
        [parseResults.data.flowchartId],
        true
      );
      if (!userFlowchartData.length) {
        return json(
          {
            message: 'Unable to locate the requested flowchart for this user.'
          },
          {
            status: 404
          }
        );
      }
      const { flowchart, programMetadata } = userFlowchartData[0];
      const programCache: ProgramCache = new Map(programMetadata?.map((prog) => [prog.id, prog]));

      logger.info(`Generating flowchart PDF for flowchart ${flowchart.id}`);

      // fetch necessary course cache info
      if (!programCache.size) {
        throw new Error('programCache is empty');
      }
      const courseCacheFlowchart = await generateCourseCacheFlowcharts([flowchart], programCache);

      // generate the PDF
      const flowchartPDFData = extractPDFDataFromFlowchart(
        flowchart,
        courseCacheFlowchart,
        programCache
      );
      const pdfBuffer = await generatePDF(flowchartPDFData);

      logger.info(`Flowchart PDF generation for flowchart ${flowchart.id} was successful`);

      // TS 6+ DOM types require the Response body to be backed by an
      // ArrayBuffer (BufferSource = ArrayBufferView<ArrayBuffer> | ArrayBuffer),
      // but Node's Buffer is backed by ArrayBufferLike. Wrap it in a plain
      // Uint8Array, which is guaranteed ArrayBuffer-backed.
      return new Response(new Uint8Array(pdfBuffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Length': pdfBuffer.length.toString()
        },
        status: 200
      });
    } else {
      const { fieldErrors: validationErrors } = z.flattenError(parseResults.error);

      return json(
        {
          message: 'Invalid input received.',
          validationErrors
        },
        {
          status: 400
        }
      );
    }
  } catch (error) {
    logger.error('an internal error occurred', error);
    return json(
      {
        message: 'An error occurred while generating flowchart PDF, please try again a bit later.'
      },
      {
        status: 500
      }
    );
  }
};
