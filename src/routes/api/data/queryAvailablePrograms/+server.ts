import { z } from 'zod';
import { initLogger } from '#lib/common/config/loggerConfig';
import { queryAvailableProgramsSchema } from '#lib/server/schema/queryAvailableProgramsSchema';
import { getProgramsFromCatalogMajor, getProgramsFromIds } from '#lib/server/db/program';
import type { Program } from '#prisma-generated';
import type { RequestHandler } from '@sveltejs/kit';

const logger = initLogger('APIRouteHandler (/api/data/queryAvailablePrograms)');

export const GET: RequestHandler = async ({ locals, url }) => {
  try {
    // ensure request is authenticated
    if (!locals.session) {
      return Response.json(
        {
          message: 'Available programs query request must be authenticated.'
        },
        {
          status: 401
        }
      );
    }

    // validation
    const data = Object.fromEntries(url.searchParams);
    const parseResults = queryAvailableProgramsSchema.safeParse({
      query: data
    });

    if (parseResults.success) {
      let results: Program[] = [];

      if (parseResults.data.query.queryType === 'byId') {
        // TODO: enable ability to fetch multiple programs?
        results = await getProgramsFromIds([parseResults.data.query.id]);
      } else {
        results = await getProgramsFromCatalogMajor(
          parseResults.data.query.catalog,
          parseResults.data.query.majorName
        );
      }

      return Response.json({
        message: 'Available programs query successful.',
        results
      });
    } else {
      const { fieldErrors: validationErrors } = z.flattenError(parseResults.error);
      return Response.json(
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
    return Response.json(
      {
        message:
          'An error occurred while querying available programs, please try again a bit later.'
      },
      {
        status: 500
      }
    );
  }
};
