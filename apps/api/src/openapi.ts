import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { createApplication } from './create-app.js';

const { app, document } = await createApplication();

try {
  await writeFile(
    resolve('openapi.json'),
    `${JSON.stringify(document, null, 2)}\n`,
    'utf8',
  );
} finally {
  await app.close();
}
