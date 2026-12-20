# nestjs-lockbot — Captcha

`Captcha` (`src/captcha.ts:22`). Given by `LockbotModule` (see `module.md`), or built directly.

## Constructor

`constructor(options: ILockbotOptions = {})` (`src/captcha.ts:33-49`). `ILockbotOptions` (`src/lockbot.interfaces.ts:5-12`): `minSecretNumber?: number`, `maxSecretNumber?: number`, `algorithm?: Algorithm | string`; missing → 0, 1000000 (`src/lockbot.enums.ts:11-14`), `Algorithm.SHA256` (`src/captcha.ts:34`).

| Refused | Throws | Line |
|---|---|---|
| an algorithm that is not one of `Algorithm` | `Error('Unsupported algorithm: <name>')` | `src/captcha.ts:40` |
| a bound that is not a safe integer, or `min > max` | `Error('Secret numbers must be two integers in order, got <min> and <max>')` | `src/captcha.ts:43` |

## Public methods

| Method | Lines | Answers | Behaviour |
|---|---|---|---|
| `generateChallenge(): Promise<IChallenge>` | `src/captcha.ts:51-61` | `{ algorithm, salt, hash }` (`src/lockbot.interfaces.ts:23-27`) | Salt = `randomBytes(32).toString('hex')` (line 52) through `secureSalt()` (line 53); number = `randomInt(min, max + 1)`, both ends included (line 54), not kept; hash computed with the secured salt (line 59). |
| `verifySolution(salt: string, hash: string, solution: number, algorithm: Algorithm \| string = this.algorithm): Promise<boolean>` | `src/captcha.ts:68-79` | `boolean` | Unknown algorithm → `false` and `logger.warn` (lines 72-73); else `antiReplay(hash)` and `preCheckValidity(salt)` (line 74), then the HMAC with the named algorithm compared by `isSameHash` (line 75). |
| `unserializeSolution(serializedSolution: string): ISolution \| null` | `src/captcha.ts:86-105` | `{ salt, hash, solution, algorithm }` (`src/lockbot.interfaces.ts:30-35`) or `null` | Splits on `:` (line 87); exactly 4 parts (line 90); non-empty salt and hash, number made of digits only (`/^[0-9]+$/`, line 144; leading zeros accepted: `007` → 7), algorithm read without case (lines 92-94). The algorithm answered is the `Algorithm` value, lower case. |

## The form line

`<salt>:<hash>:<solution>:<algorithm>`, written by `stringifySolution()` of `@blackcube/lockbot` and by the `lockbot-security` attribute of `@blackcube/aurelia-lockbot`. Read back, then verified with the algorithm it names:

```typescript
const solution = this.captcha.unserializeSolution(line);
let isVerified = false;

if (solution !== null) {
    isVerified = await this.captcha.verifySolution(solution.salt, solution.hash, solution.solution, solution.algorithm);
}
```

## Protected methods

| Method | Lines | Role | Default |
|---|---|---|---|
| `antiReplay(hash: string): Promise<boolean>` | `src/captcha.ts:108-110` | first check of `verifySolution()` | `true` |
| `preCheckValidity(salt: string): Promise<boolean>` | `src/captcha.ts:113-115` | after `antiReplay()` | `true` |
| `secureSalt(salt: string): Promise<string>` | `src/captcha.ts:118-120` | in `generateChallenge()`, before the HMAC | the salt unchanged |
| `findAlgorithm(algorithmName: string): Algorithm \| undefined` | `src/captcha.ts:123-127` | the `Algorithm` of a name, case ignored | — |
| `computeHash(algorithm, salt, secretNumber): string` | `src/captcha.ts:130-132` | the HMAC of the contract, hexadecimal | — |
| `isSameHash(expectedHash, receivedHash): boolean` | `src/captcha.ts:135-140` | `false` when the lengths differ, else `timingSafeEqual` | — |

The first three are the extension points (see `extension.md`); the last three are for a class that redefines `generateChallenge()` or `verifySolution()`.

## Algorithm

`enum Algorithm` (`src/lockbot.enums.ts:3-8`): `SHA1 = 'sha1'`, `SHA256 = 'sha256'`, `SHA384 = 'sha384'`, `SHA512 = 'sha512'`. The value is both the name sent to the browser and the name `createHmac()` takes.

## Do / do not

- Do pass the algorithm of the solution to `verifySolution()` when it comes from a form line; omitted, the captcha verifies with its own.
- Do keep `maxSecretNumber` equal to the `max` the browser side searches up to (default 1000000 on both sides).
- Do not catch exceptions to detect a wrong solution: a wrong solution is `false` or `null`.
- Do not change the HMAC order or the line format without changing the browser side and `blackcube/lockbot` in the same release.
