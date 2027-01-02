import { Prisma } from '#prisma-generated';
import { prismaClient } from '#lib/server/db/prisma';
import { MAX_SEARCH_RESULTS_RETURN_COUNT } from '#lib/common/config/catalogSearchConfig';
import type { CatalogSearchValidFields } from '#lib/server/schema/searchCatalogSchema';
import type { APICourse, TermTypicallyOffered } from '#prisma-generated';
import type { APICourseFull, CatalogSearchResults } from '#lib/types';

function mapDBFullCourseDataRawToAPICourseFull(
  courses: (APICourse & {
    termSummer: number | null;
    termFall: number | null;
    termWinter: number | null;
    termSpring: number | null;
  })[]
): APICourseFull[] {
  return courses.map((dbCourseDataRaw) => {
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
}

// maps the shape returned by `include: { termTypOffRelation: true }` (nested relation
// object) to APICourseFull, mirroring mapDBFullCourseDataRawToAPICourseFull which maps
// the flattened LEFT JOIN shape from raw queries. Unlike raw queries, the typed client
// converts the gwr/uscp and term columns to real booleans, so no coalescing is needed.
function mapDBCourseWithTermRelationToAPICourseFull(
  courses: (APICourse & { termTypOffRelation: TermTypicallyOffered | null })[]
): APICourseFull[] {
  return courses.map((course) => {
    const { termTypOffRelation, ...crs } = course;

    // If no TTO data is present, the relation is null, matching the LEFT JOIN behavior
    return {
      ...crs,
      dynamicTerms:
        termTypOffRelation === null
          ? null
          : {
              termSummer: termTypOffRelation.termSummer,
              termFall: termTypOffRelation.termFall,
              termWinter: termTypOffRelation.termWinter,
              termSpring: termTypOffRelation.termSpring
            }
    };
  });
}

export async function getCourseData(
  searchCourses: {
    id: string;
    catalog: string;
  }[]
): Promise<APICourseFull[]> {
  const inputCourses = searchCourses.map(
    (searchCourse) => Prisma.sql`(${Prisma.join([searchCourse.id, searchCourse.catalog])})`
  );

  // use raw query here bc Prisma doesn't currently use joins
  // and raw join here is much more efficient than the auto multi-query fetch
  // for relations that Prisma uses, see here:
  // https://github.com/prisma/prisma/discussions/8840
  // https://github.com/prisma/prisma/issues/4997

  // most of the delay that comes from this is network latency and size of data
  // -- running this query on the db is almost instantaneous

  // fetch the courses from the DB
  // ternary to make sure we only query if we have courses to query for
  return inputCourses.length
    ? mapDBFullCourseDataRawToAPICourseFull(
        await prismaClient.$queryRaw<
          (APICourse & {
            termSummer: number | null;
            termFall: number | null;
            termWinter: number | null;
            termSpring: number | null;
          })[]
        >`SELECT * FROM Course LEFT JOIN TermTypicallyOffered USING (id, catalog) WHERE (id, catalog) IN (${Prisma.join(
          inputCourses
        )})`
      )
    : [];
}

export async function searchCatalog(
  catalog: string,
  query: string,
  field: CatalogSearchValidFields
): Promise<CatalogSearchResults> {
  // uses Prisma's native full-text search, which compiles to
  // MySQL's MATCH (...) AGAINST (... IN BOOLEAN MODE) against the @@fulltext indexes
  // on APICourse, with `_relevance` ordering by the FTS relevance score.
  // see https://www.prisma.io/docs/orm/v7/prisma-client/queries/full-text-search
  const courses = await prismaClient.aPICourse.findMany({
    // the search field is constrained to the fulltext-indexed columns by zod,
    // so branch explicitly to keep the where clause typed
    where:
      field === 'id'
        ? { catalog, id: { search: query } }
        : { catalog, displayName: { search: query } },
    // must use the array form to combine _relevance with other sort keys
    orderBy: [{ _relevance: { fields: [field], search: query, sort: 'desc' } }, { id: 'asc' }],
    // limit by 1 more than max so we can detect if we went over
    take: MAX_SEARCH_RESULTS_RETURN_COUNT + 1,
    // relationJoinStrategy 'join' (default with relationJoins preview feature)
    // will grab this in a single query instead of multiple extra queries
    include: { termTypOffRelation: true }
  });

  const results = mapDBCourseWithTermRelationToAPICourseFull(courses);

  return {
    searchResults: results.slice(0, MAX_SEARCH_RESULTS_RETURN_COUNT),
    searchLimitExceeded: results.length > MAX_SEARCH_RESULTS_RETURN_COUNT,
    searchValid: true
  };
}
