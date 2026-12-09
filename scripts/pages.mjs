import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { demoWorkspace } from '../src/data/demo.js';

const out = '.artifacts/pages';
const routes = ['tasks', 'board', 'projects', 'team', 'settings'];
for (const { id } of demoWorkspace().projects) routes.push('projects/' + id);
for (const route of routes) {
  await mkdir(out + '/' + route, { recursive: true });
  await copyFile(out + '/index.html', out + '/' + route + '/index.html');
}
await copyFile(out + '/index.html', out + '/404.html');
await writeFile(out + '/.nojekyll', '');
