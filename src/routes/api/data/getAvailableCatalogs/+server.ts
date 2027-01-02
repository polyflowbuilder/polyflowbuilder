import { initLogger } from '#lib/common/config/loggerConfig';
import { getCatalogs } from '#lib/server/db/catalog';
import type { RequestHandler } from '@sveltejs/kit';

const logger = initLogger('APIRouteHandler (/api/data/getAvailableCatalogs)');

export const GET: RequestHandler = async ({ locals }) => {
  try {
    // ensure request is authenticated
    if (!locals.session) {
      return Response.json(
        {
          message: 'Request must be authenticated.'
        },
        {
          status: 401
        }
      );
    }

    // return the data
    return Response.json({
      catalogs: await getCatalogs()
    });
  } catch (error) {
    logger.error('an internal error occurred', error);
    return Response.json(
      {
        message:
          'An error occurred while fetching available catalogs, please try again a bit later.'
      },
      {
        status: 500
      }
    );
  }
};
