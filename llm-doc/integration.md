# nestjs-lockbot — Integration

## Split

- Package: the `Captcha` and `LockbotModule`. No route, no controller, no storage.
- Application: the options, the controllers and their paths, the validation of the bodies, the form and its field, and — for a stricter captcha — the class that extends `Captcha` and where it keeps what it remembers.

## Installation

```bash
npm install @blackcube/nestjs-lockbot
```

The package ships `dist/`, `docs/`, `llm-doc/` and `CHANGELOG.md` (`package.json` `files`); `prepublishOnly` builds `dist/`.

## Module

`LockbotModule.forRoot(options)` or `forRootAsync({ imports, inject, useFactory })` in the root module, once: see `module.md`.

## Routes

The application writes them; `Captcha` is injected by its class.

```typescript
@Get('lockbot/challenge')
challenge(): Promise<IChallenge> {
    return this.captcha.generateChallenge();
}

@Post('lockbot/solution')
@HttpCode(200)
async solution(@Body() solution: ISolution): Promise<{ captcha: boolean }> {
    return { captcha: await this.captcha.verifySolution(solution.salt, solution.hash, solution.solution, solution.algorithm) };
}
```

The answers match the handlers of `blackcube/lockbot`: the challenge as JSON; the verdict `{"captcha": bool}`, status 200 — NestJS answers 201 to a `@Post` without `@HttpCode(200)`; the browser side accepts any 2xx, the verdict is the body. The body of the verdict route is `{algorithm, salt, hash, solution}`, `solution` a number (`verifySolution()` of `@blackcube/lockbot`); checking it is the validation of the application. The paths are the application's; the browser side receives them as URLs.

## Browser side

| Browser | This package |
|---|---|
| `getChallenge(url)` | a `GET` route answering `generateChallenge()` |
| `solveChallenge(challenge, max)` | `max` = `maxSecretNumber` |
| `stringifySolution(solution)` → form field | `unserializeSolution()` + `verifySolution(…, solution.algorithm)` in the route of the form |
| `verifySolution(url, solution)` (JSON) | a `POST` route answering `{ captcha: await verifySolution(…) }` |

## Differences with blackcube/lockbot

| | PHP | NestJS |
|---|---|---|
| instance | built by the container | one, global, shared by every request |
| algorithm of a solution | `setAlgorithm()` on the instance, then `verifySolution()` | fourth argument of `verifySolution()`; no `setAlgorithm` |
| asynchronous | no | `generateChallenge`, `verifySolution`, the three extension points |
| range out of order | `ValueError` at the first `generateChallenge()` | thrown when the `Captcha` is built (`src/captcha.ts:42-44`) |
| unknown algorithm in a solution | `InvalidArgumentException`, caught and logged by `LockbotSolutionHandler` | `false` and `logger.warn` (`src/captcha.ts:72-73`) |
| routes | two PSR-15 handlers | none: the controllers of the application |

## Tests

- Jest with `ts-jest` (`jest.config.js`, `tsconfig.spec.json`), `npm test` runs Node with `--experimental-vm-modules`. `src/captcha.spec.ts`: 18 tests on 2026-12-19 (15 `Captcha`, 3 `LockbotModule`). No server, no network, no environment variable, no mock.
- Reference: `REFERENCE_SOLUTIONS` (`src/captcha.spec.ts:14-33`), 3 challenges of `Captcha(0, 50, algorithm)->generateChallenge()` of `blackcube/lockbot` — `sha1` → 25, `sha256` → 19, `sha512` → 3 — with the number its `verifySolution()` accepted. The same challenges as `tests/Support/ReferenceSolutions.php` of the PHP package and the tests of `@blackcube/lockbot`.
- The extension points are overridden one by one (`src/captcha.spec.ts:51-67`).

```bash
npm install
npm run build
npm test
```

A reference challenge is a measurement, not an expectation written by hand: never edit one to make a test pass. A red test means the NestJS no longer agrees with the PHP.
