/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'no-orphans',
      severity: 'error',
      from: {
        orphan: true,
        pathNot: ['^src/main\\.ts$', '^scripts/', '\\.d\\.ts$', '\\.test\\.ts$', '^[^/]+\\.(c?js|ts)$'],
      },
      to: {},
    },
    {
      name: 'lib-no-ui',
      comment: 'src/lib is pure logic: no components, no Svelte',
      severity: 'error',
      from: { path: '^src/lib/' },
      to: { path: ['^src/components/', '\\.svelte$', '^node_modules/svelte/'] },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
