# @blackcube/nestjs-lockbot — LLM index

**Role:** proof of work captcha that a NestJS application adds to itself: the `Captcha` (generate a challenge `{algorithm, salt, hash}`, verify a solution, read back the line a form posts) and `LockbotModule`, which gives one `Captcha` to the application. Not a server: the application declares the routes and the form. The browser side is `@blackcube/lockbot` (service) or `@blackcube/aurelia-lockbot` (attribute on the form); the same captcha for Yii3 is `blackcube/lockbot`.

## Package card

| | |
|---|---|
| Package | `@blackcube/nestjs-lockbot` (`package.json:2`) |
| Entry point | the package root only (`src/index.ts:1-4`): `Captcha`, `Algorithm`, `LockbotModule`, types `IChallenge`, `ILockbotAsyncOptions`, `ILockbotOptions`, `ISolution` |
| Classes | `Captcha` (`src/captcha.ts:22`), `LockbotModule` (`src/lockbot.module.ts:14`), `enum Algorithm` (`src/lockbot.enums.ts:3-8`) |
| Defaults | `minSecretNumber` 0, `maxSecretNumber` 1000000 (`src/lockbot.enums.ts:11-14`), `Algorithm.SHA256` (`src/captcha.ts:34`) |
| Builds | ES module `dist/index.es.js`, CommonJS `dist/index.cjs`, declarations `dist/types/` (`package.json`, `rollup.config.js`) |
| Requires | peer `@nestjs/common` ^12.1.3; `node:crypto` at run time, nothing else |
| Same captcha elsewhere | `blackcube/lockbot` (Yii3 handlers, Packagist, GitHub `blackcubeio/lockbot`) |
| Browser side | `@blackcube/lockbot` (npm, GitHub `blackcubeio/nodejs-lockbot`), `@blackcube/aurelia-lockbot` (npm, GitHub `blackcubeio/aurelia-lockbot`) |
| License | BSD-3-Clause |

## Rules

- The contract: `hash = createHmac(algorithm, salt).update(String(number)).digest('hex')` — the salt is the KEY, the number in decimal is the MESSAGE (`src/captcha.ts:130-132`). The browser side and the PHP use the same order; reversing it breaks every client.
- The algorithm is one of `Algorithm`, read without its case (`src/captcha.ts:123-127`). Anything else, WebCrypto names (`SHA-256`) included, throws `Unsupported algorithm: <name>` when the `Captcha` is built (`src/captcha.ts:40`) and makes `verifySolution()` answer `false` with a warning in the log (`src/captcha.ts:72-73`).
- The algorithm of a solution is the fourth argument of `verifySolution()`, the one of the captcha when omitted (`src/captcha.ts:68`). The instance never changes after construction: all its fields are `readonly` (`src/captcha.ts:23-29`).
- A wrong solution is `false`, never an exception: `verifySolution()` (`src/captcha.ts:68-79`), `unserializeSolution()` → `null` (`src/captcha.ts:86-105`).
- `antiReplay()` then `preCheckValidity()` run BEFORE the HMAC; either `false` refuses without computing it (`src/captcha.ts:74`).
- The range is checked when the `Captcha` is built: not two safe integers in order → throws `Secret numbers must be two integers in order, got <min> and <max>` (`src/captcha.ts:42-44`).
- `generateChallenge()`, `verifySolution()` and the three extension points are asynchronous; `unserializeSolution()` is not.
- The package declares no route and no controller.

## Parts

| File | Content | Read when |
|---|---|---|
| `captcha.md` | `Captcha`: constructor, the three public methods, the contract, the form line, the algorithm, the protected methods. | before generating or verifying a challenge |
| `module.md` | `LockbotModule`: `forRoot`, `forRootAsync`, the options, the provider it declares. | before importing the module |
| `integration.md` | Installation, module, routes of the application, the browser side, differences with the PHP, tests and their references. | before plugging the package in or running its tests |
| `extension.md` | What extends (the three protected methods, a class under the `Captcha` token), what does not, how a change is made. | before changing or extending the package |
