// Runs specs or suites by name: npm run test:run -- <name...>   (names come from test-api.registry.ts)
import { spawnSync } from 'node:child_process';
import { apiSpecs, apiSuites, getSpecFiles } from '../src/config/test-api.registry.ts';

const names = process.argv.slice(2);
if (names.length === 0) {
  console.error('Usage: npm run test:run -- <spec or suite name...>');
  console.error(`Specs:  ${Object.keys(apiSpecs).join(', ')}`);
  console.error(`Suites: ${Object.keys(apiSuites).join(', ')}`);
  process.exit(1);
}

let files: string[];
try {
  files = getSpecFiles(names);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const result = spawnSync('npx', ['playwright', 'test', ...files], { stdio: 'inherit', shell: true });
process.exit(result.status ?? 1);
