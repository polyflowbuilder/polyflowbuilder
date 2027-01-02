import { prismaClient } from '#lib/server/db/prisma';
import type { Program } from '#prisma-generated';

export async function getProgramsFromIds(programIds: string[]): Promise<Program[]> {
  const res = await prismaClient.program.findMany({
    where: {
      id: {
        in: programIds
      }
    }
  });

  // need to sort records from db because their order is indeterministic
  // and in this context the order of the records needs to exactly match
  // the order of the input or else downstream routines could fail
  // see templateFlowchart.ts
  const sortedRes = res
    .map((prog) => {
      const idx = programIds.findIndex((id) => prog.id === id);
      if (idx === -1) {
        throw new Error(
          `program: cannot find program ID ${
            prog.id
          } in input program ID list ${programIds.toString()}`
        );
      }

      return {
        idx,
        prog
      };
    })
    .sort((a, b) => a.idx - b.idx)
    .map(({ prog }) => prog);

  return sortedRes;
}

export async function getProgramMajorsFromCatalog(catalog: string): Promise<string[]> {
  // uses groupBy for a server-side SELECT DISTINCT, since Prisma's
  // `distinct` fetches all rows and dedups in memory instead
  // see https://www.prisma.io/docs/orm/prisma-client/queries/aggregation-grouping-summarizing
  const majors = await prismaClient.program.groupBy({
    by: ['majorName'],
    where: {
      catalog
    },
    orderBy: {
      majorName: 'asc'
    }
  });

  return majors.map(({ majorName }) => majorName);
}

export async function getProgramsFromCatalogMajor(
  catalog: string,
  majorName: string
): Promise<Program[]> {
  return await prismaClient.program.findMany({
    where: {
      catalog,
      majorName
    },
    orderBy: {
      concName: 'asc'
    }
  });
}
