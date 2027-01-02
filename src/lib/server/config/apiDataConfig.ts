import { ObjectMap } from '#lib/common/util/ObjectMap';
import { initLogger } from '#lib/common/config/loggerConfig';
import { prismaClient } from '#lib/server/db/prisma';
import type { APICourseFull, APIData } from '#lib/types';
import type { APICourse, DBNotification } from '#prisma-generated';

const logger = initLogger('Config/APIDataConfig');

export const apiData: APIData = {
  catalogs: [],
  startYears: [],
  programData: new Map(),

  courseData: new ObjectMap(),
  geCourseData: [],
  reqCourseData: []
};

export const notificationData: DBNotification[] = [];

// TODO: once we move API to another service/cache/whatnot, do a left join
// on coursedata and all metadata (ge course data, req, term typically offered, etc)
// TODO: rethink the API data so that we don't need to load all of it in like this
// for the application to run successfully
export async function init(): Promise<void> {
  logger.info('Loading API data into main memory ...');

  const dbCatalogs = await prismaClient.catalog.findMany();
  const dbStartYears = await prismaClient.startYear.findMany();
  const dbProgramData = await prismaClient.program.findMany();

  // use raw query here bc Prisma doesn't currently use joins
  // and raw join here is much more efficient than the auto multi-query fetch
  // for relations that Prisma uses, see here:
  // https://github.com/prisma/prisma/discussions/8840
  // https://github.com/prisma/prisma/issues/4997

  // most of the delay that comes from this is network latency and size of data
  // -- running this query on the db is almost instantaneous
  const dbCourseData: APICourseFull[] = (
    await prismaClient.$queryRaw<
      (APICourse & {
        termSummer: number | null;
        termFall: number | null;
        termWinter: number | null;
        termSpring: number | null;
      })[]
    >`SELECT * FROM Course LEFT JOIN TermTypicallyOffered USING (id, catalog)`
  ).map((dbCourseDataRaw) => {
    const { termSummer, termFall, termWinter, termSpring, ...crs } = dbCourseDataRaw;

    // If no tto data is present, all four entries will be null, so just pick one to check.
    // The uscpCourse and gwrCourse fields are typed as boolean but actually have values '1' or '0',
    // so they must be coalesced to booleans
    return {
      ...crs,
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-conversion
      uscpCourse: !!crs.uscpCourse,
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-conversion
      gwrCourse: !!crs.gwrCourse,
      dynamicTerms:
        termSummer === null
          ? null
          : {
              termSummer: !!termSummer,
              termFall: !!termFall,
              termWinter: !!termWinter,
              termSpring: !!termSpring
            }
    };
  });

  const dbGECourseData = await prismaClient.gECourse.findMany();
  const dbReqCourseData = await prismaClient.courseRequisite.findMany();

  const dbNotificationData = await prismaClient.dBNotification.findMany();

  // initialize program metadata
  apiData.catalogs = dbCatalogs.map((v) => v.catalog);
  apiData.startYears = dbStartYears.map((v) => v.year);
  dbProgramData.forEach((prog) => {
    apiData.programData.set(prog.id, prog);
  });

  // initialize course data
  dbCourseData.forEach((course) => {
    apiData.courseData.set(
      {
        catalog: course.catalog,
        id: course.id
      },
      course
    );
  });
  apiData.geCourseData = dbGECourseData;
  apiData.reqCourseData = dbReqCourseData;

  // init notification metadata
  for (const dbNotification of dbNotificationData) {
    notificationData.push(dbNotification);
  }

  logger.info('API data fetch complete');
}
