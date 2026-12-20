/**
 * The test suite of the captcha — the reference challenges of blackcube/lockbot replayed, no mock.
 *
 * `--experimental-vm-modules` (`npm test`): the NestJS 12 packages are ES modules, and Jest only `require`s an ES module
 * natively with this flag on Node 26 (the same measure as `@blackcube/nestjs-resumablejs`). The TypeScript is compiled
 * to CommonJS for Jest (`tsconfig.spec.json`), the package itself by Rollup (`tsconfig.json`).
 */
export default {
    moduleFileExtensions: ['js', 'json', 'ts'],
    rootDir: '.',
    roots: ['<rootDir>/src'],
    testRegex: '.*\\.spec\\.ts$',
    transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.spec.json' }],
    },
    testEnvironment: 'node',
};
