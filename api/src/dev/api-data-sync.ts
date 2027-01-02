import fs from 'fs';
import path from 'path';
import { ZodError } from 'zod';
import { prismaClient } from '#lib/server/db/prisma';
import { apiRoot, getFiles } from './common';
import { flowchartValidationSchema } from '#lib/common/schema/flowchartSchema';
import type {
  Prisma,
  Program,
  GECourse,
  APICourse,
  CourseRequisite,
  TemplateFlowchart,
  TermTypicallyOffered
} from '#prisma-generated';

interface TemplateFlowchartMetadata {
  flows: Program[];
  cSheets: Program[];
}

async function clearAPIData() {
  console.log('clearing API data from database ...');
  await prismaClient.$transaction([
    prismaClient.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE Flowchart;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE TermTypicallyOffered;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE GECourse;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE CourseRequisite;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE Course;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE TemplateFlowchart;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE Program;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE StartYear;'),
    prismaClient.$executeRawUnsafe('TRUNCATE TABLE Catalog;'),
    prismaClient.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1;')
  ]);
}

async function syncCatalogStartYears() {
  console.log('starting db sync of catalog and start years ...');

  const catalogYears = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/cpslo-catalog-years.json`, 'utf8')
  ) as string[];
  const startYears = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/cpslo-start-years.json`, 'utf8')
  ) as string[];

  await prismaClient.catalog.createMany({
    data: catalogYears.map((catalog) => {
      return {
        catalog
      };
    }),
    skipDuplicates: true
  });

  await prismaClient.startYear.createMany({
    data: startYears.map((year) => {
      return {
        year
      };
    }),
    skipDuplicates: true
  });

  console.log('sync of catalog and start years complete');
}

async function syncCourseData() {
  console.log('starting db sync of course data ...');

  const catalogYears = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/cpslo-catalog-years.json`, 'utf8')
  ) as string[];

  for (const curCatalogYear of catalogYears) {
    console.log('syncing course data for catalog', curCatalogYear);

    const courseData = JSON.parse(
      fs.readFileSync(`${apiRoot}/data/courses/${curCatalogYear}/${curCatalogYear}.json`, 'utf8')
    ) as APICourse[];
    const geCourseData = JSON.parse(
      fs.readFileSync(`${apiRoot}/data/courses/${curCatalogYear}/${curCatalogYear}-GE.json`, 'utf8')
    ) as GECourse[];
    const reqCourseData = JSON.parse(
      fs.readFileSync(
        `${apiRoot}/data/courses/${curCatalogYear}/${curCatalogYear}-req.json`,
        'utf8'
      )
    ) as CourseRequisite[];

    await prismaClient.aPICourse.createMany({
      data: courseData,
      skipDuplicates: true
    });

    // set course overrides
    if (
      fs.existsSync(`${apiRoot}/data/courses/${curCatalogYear}/${curCatalogYear}-override.json`)
    ) {
      console.log('applying course override data for catalog', curCatalogYear);
      const courseOverrideData = JSON.parse(
        fs.readFileSync(
          `${apiRoot}/data/courses/${curCatalogYear}/${curCatalogYear}-override.json`,
          'utf8'
        )
      ) as APICourse[];

      for (const course of courseOverrideData) {
        console.log('update course', course.id);
        await prismaClient.aPICourse.update({
          data: {
            desc: course.desc,
            addl: course.addl
          },
          where: {
            id_catalog: {
              catalog: course.catalog,
              id: course.id
            }
          }
        });
      }
    }

    await prismaClient.gECourse.createMany({
      data: geCourseData
    });
    await prismaClient.courseRequisite.createMany({
      data: reqCourseData.map((data) => {
        return {
          catalog: data.catalog,
          id: data.id,
          // see https://github.com/prisma/prisma/issues/9247
          // will never be null, so overwrite this way (even tho not recommended)
          prerequisite: data.prerequisite as Prisma.JsonArray,
          corequisite: data.corequisite as Prisma.JsonArray,
          recommended: data.recommended as Prisma.JsonArray,
          concurrent: data.concurrent as Prisma.JsonArray
        };
      })
    });

    console.log('complete syncing course data for catalog', curCatalogYear);
  }

  console.log('db sync of course data finished successfully');
}

async function syncProgramData() {
  // TODO: improve name here, but these are programs for all catalogs before 26-28
  const programDataExistingCatalogs = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/cpslo-template-flow-data.json`, 'utf8')
  ) as TemplateFlowchartMetadata;

  const programData20262028Catalog = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/2026-2028-cpslo-template-flow-data.json`, 'utf8')
  ) as TemplateFlowchartMetadata;

  const programData = programDataExistingCatalogs.flows.concat(programData20262028Catalog.flows);

  console.log('syncing program data with db ...');
  await prismaClient.program.createMany({
    data: programData
  });
  console.log('program sync complete');
}

async function syncTermTypicallyOfferedData() {
  const termTypicallyOfferedData = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/cpslo-term-typically-offered.json`, 'utf8')
  ) as TermTypicallyOffered[];

  console.log('syncing term typically offered data with db ...');
  await prismaClient.termTypicallyOffered.createMany({
    data: termTypicallyOfferedData
  });
  console.log('term typically offered sync complete');
}

async function syncTemplateFlowcharts() {
  console.log('starting update of default flows to database ...');

  // load template data
  const flowDataLinks = JSON.parse(
    fs.readFileSync(`${apiRoot}/data/cpslo-template-flow-data.json`, 'utf8')
  ) as TemplateFlowchartMetadata;

  const defaultFlows: TemplateFlowchart[] = [];

  // recursively find all JSON files and insert into db
  for await (const f of getFiles(`${apiRoot}/data/flows/json/dflows`)) {
    if (path.extname(f) === '.json') {
      console.log(`validating schema for ${f}`);

      try {
        const rawFlowData = JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, unknown>;
        const defaultFlowData = flowchartValidationSchema.parse({
          ...rawFlowData,
          lastUpdatedUTC: new Date(rawFlowData.lastUpdatedUTC as string)
        });

        const flowProgramData = flowDataLinks.flows.find(
          (flowDataLinkEntry) => flowDataLinkEntry.id === defaultFlowData.programId[0]
        );

        if (!flowProgramData) {
          console.log('FLOWPROGRAMDATA RETURNED UNDEFINED, SKIPPING (most likely a name mismatch)');
          continue;
        }

        // create appropriate TemplateFlowchart entry
        defaultFlows.push({
          programId: flowProgramData.id,
          flowUnitTotal: defaultFlowData.unitTotal,
          termData: defaultFlowData.termData,
          version: defaultFlowData.version
        });
      } catch (e) {
        if (e instanceof ZodError) {
          console.log('flowchart validation failed', e);
        } else {
          console.log('error occurred while getting flow-specific notes, skipping', e);
        }

        // force an abort to make sure all flowcharts are valid
        process.exit(-1);
      }
    }
  }

  console.log('setup default flows, uploading ...');
  // fs.writeFileSync('allDFlowsOut.json', JSON.stringify(defaultFlows, null, 2));

  await prismaClient.templateFlowchart.createMany({
    data: defaultFlows
  });

  console.log('finished updating default flows DB');
}

async function syncAllAPIData() {
  await clearAPIData();
  await syncCatalogStartYears();
  await syncCourseData();
  await syncProgramData();
  await syncTermTypicallyOfferedData();
  await syncTemplateFlowcharts();
}

// how to run: (in dev dir) "npx tsx api-data-sync.ts"

if (process.env.API_DATA_SYNC_SETTINGS) {
  const options = process.env.API_DATA_SYNC_SETTINGS.split(',');
  console.log('found sync settings', options);

  if (options.includes('templateFlowcharts')) {
    console.log('syncing templateFlowcharts');
    await prismaClient.templateFlowchart.deleteMany();
    await syncTemplateFlowcharts();
  }

  if (options.includes('catalogStartYears')) {
    console.log('syncing catalogStartYears');
    await prismaClient.startYear.deleteMany();
    await syncCatalogStartYears();
  }
} else {
  console.log('no sync settings found, executing full replace');
  await syncAllAPIData();
}

// Prisma 7 runs queries through the mariadb driver adapter, whose connection
// pool keeps the Node event loop alive. Without disconnecting, the script
// finishes its work but the process hangs instead of exiting.
// (Prisma 5/6 ran queries in a separate engine process, so this wasn't needed.)
await prismaClient.$disconnect();
