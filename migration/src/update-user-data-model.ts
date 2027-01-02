// utility script to update user data model to the latest version

import fs from 'fs';
import path from 'path';
import * as apiDataConfig from '#lib/server/config/apiDataConfig';
import { getFiles } from '#api/src/dev/common';
import { v4 as uuid } from 'uuid';
import { prismaClient } from '#lib/server/db/prisma';
import { updateFlowchartDataModel } from '#lib/server/util/userDataModelSync';
import type { User } from '#prisma-generated';
import type { Flowchart } from '#lib/common/schema/flowchartSchema';

// first init apidata
await apiDataConfig.init();

async function updateUserFlowchartDataModels() {
  await apiDataConfig.init();
  for await (const f of getFiles('../data/dump')) {
    if (path.extname(f) === '.json') {
      console.log(`attempt data version update for user data ${f}`);

      const userData = JSON.parse(fs.readFileSync(f, 'utf8')) as {
        username: string;
        password: string;
        email: string;
        createDate: string;
        lastLoginDate: string;
        data: {
          flows: Record<string, unknown>[];
          notifs: number[];
        };
      };

      // build new user object
      const newUserData: User = {
        id: uuid(),
        username: userData.username,
        password: userData.password,
        email: userData.email,
        createDateUTC: new Date(userData.createDate),
        lastLoginTimeUTC: new Date(userData.lastLoginDate)
      };

      const updatedFlowcharts: Flowchart[] = [];

      // update each flowchart
      for (const flow of userData.data.flows) {
        // there are flows in prod data that are just null for some reason, skip these
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        if (flow?.dataModelVersion || flow?.version) {
          updatedFlowcharts.push(updateFlowchartDataModel(newUserData.id, flow));
        }
      }

      fs.writeFileSync(
        `../data/updated/${path.basename(f)}`,
        JSON.stringify(
          {
            user: newUserData,
            flows: updatedFlowcharts
          },
          null,
          2
        )
      );
    }
  }
}

await updateUserFlowchartDataModels();

// Prisma 7's driver adapter pool keeps the event loop alive; disconnect so the process exits
await prismaClient.$disconnect();
