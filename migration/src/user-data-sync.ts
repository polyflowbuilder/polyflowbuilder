// utility script to persist updated user data to new db

import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { getFiles } from '#api/src/dev/common';
import { prismaClient } from '#lib/server/db/prisma';
import { flowchartValidationSchema } from '#lib/common/schema/flowchartSchema';
import { convertFlowchartToDBFlowchart } from '#lib/server/util/flowDataUtil';
import type { Flowchart } from '#lib/common/schema/flowchartSchema';
import type { DBFlowchart, User } from '#prisma-generated';

async function syncUserData() {
  console.log('starting sync of user data to database ...');

  const dataToUpload: {
    user: User;
    flows: DBFlowchart[];
  }[] = [];

  // recursively find all JSON files and insert into db
  for await (const f of getFiles('../data/updated')) {
    if (path.extname(f) === '.json') {
      console.log(`validating data for user ${f}`);

      try {
        const { user: userMetadata, flows: userFlowData } = JSON.parse(
          fs.readFileSync(f, 'utf8')
        ) as {
          user: User;
          flows: Flowchart[];
        };

        const userDataUpload = {
          user: userMetadata,
          flows: [] as DBFlowchart[]
        };

        userFlowData.forEach((flow, idx) => {
          const parseResults = flowchartValidationSchema.safeParse({
            ...flow,
            // deserialize into object for validation
            lastUpdatedUTC: new Date(flow.lastUpdatedUTC)
          });

          // do it this way to fix type error with discriminated union
          if (!parseResults.success) {
            console.log(
              `user [${userMetadata.username}] flow [${flow.name}] failed validation with the following errors (will be skipped):`,
              z.flattenError(parseResults.error)
            );
          } else {
            userDataUpload.flows.push(
              convertFlowchartToDBFlowchart({
                flowchart: parseResults.data,
                pos: idx
              })
            );
          }
        });

        console.log('successfully validated data for user', userMetadata.username);
        dataToUpload.push(userDataUpload);
      } catch {
        console.log('error with parsing (most likely file is empty)');
      }
    }
  }

  console.log('validated user data, uploading ...');

  for (const user of dataToUpload) {
    console.log('syncing user data for', user.user.username);
    await prismaClient.user.create({
      data: user.user
    });
    await prismaClient.dBFlowchart.createMany({
      // @ts-expect-error this works
      data: user.flows.map((flow) => {
        // see https://stackoverflow.com/questions/70787660/generated-types-in-prisma-do-not-have-optional-fields-as-defined-in-the-schema
        // for why we have this deletion here
        // @ts-expect-error this works
        delete flow.validationData;
        return {
          ...flow
        };
      })
    });
  }

  console.log('finished syncing user data to db');
}

await syncUserData();

// Prisma 7's driver adapter pool keeps the event loop alive; disconnect so the process exits
await prismaClient.$disconnect();
