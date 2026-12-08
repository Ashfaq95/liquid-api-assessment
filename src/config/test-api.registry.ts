// Named specs and suites, run with: npm run test:run -- <name>
export const apiSpecs = {
  block: 'tests/api/block.spec.ts',
  transaction: 'tests/api/transaction.spec.ts',
  tipHeight: 'tests/api/tip-height.spec.ts',
  errorResponses: 'tests/api/error-responses.spec.ts',
};

export const apiSuites = {
  blocks: [apiSpecs.block, apiSpecs.tipHeight],
  transactions: [apiSpecs.transaction],
  negativeCases: [apiSpecs.errorResponses],
  regression: Object.values(apiSpecs),
};

export function getSpecFiles(names: string[]): string[] {
  const available: Record<string, string | string[]> = { ...apiSpecs, ...apiSuites };

  const unknown = names.filter((name) => !(name in available));
  if (unknown.length > 0) {
    throw new Error(`Unknown spec or suite: ${unknown.join(', ')}. Available: ${Object.keys(available).join(', ')}`);
  }

  return [...new Set(names.flatMap((name) => available[name]))];
}
