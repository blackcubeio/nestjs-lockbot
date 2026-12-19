# The captcha

One class, `Captcha`: it generates a challenge, verifies a solution and reads back the line a form posts.
`LockbotModule` gives it, built from the options (see [installation.md](installation.md)).

```typescript
import { Captcha } from '@blackcube/nestjs-lockbot';

const captcha = new Captcha({ minSecretNumber: 0, maxSecretNumber: 1000000, algorithm: 'sha256' });
```

## Methods

| Method | Answers | Role |
|---|---|---|
| `generateChallenge()` | `Promise<IChallenge>`: `{ algorithm, salt, hash }` | a new challenge |
| `verifySolution(salt, hash, solution, algorithm?)` | `Promise<boolean>` | `true` when `hash` is the HMAC of `solution` keyed by `salt` |
| `unserializeSolution(line)` | `ISolution \| null`: `{ salt, hash, solution, algorithm }` | the line a form posts, read back |

## Generating a challenge

```typescript
const challenge = await captcha.generateChallenge();
// { algorithm: 'sha256', salt: '<64 hexadecimal characters>', hash: '<hexadecimal HMAC>' }
```

The secret number is drawn at random between `minSecretNumber` and `maxSecretNumber`, both included; it is not kept.
The salt is 32 random bytes in hexadecimal, passed through `secureSalt()` (see below) before it is used.

## The contract

```
hash = HMAC(algorithm, key: salt, message: the secret number in decimal)
```

That is `createHmac(algorithm, salt).update(String(number)).digest('hex')`, the `hash_hmac` of the PHP. The browser
tries every number from `0` until its own HMAC equals `hash`; the number it stops on is the solution.

## Verifying a solution

```typescript
const isVerified = await captcha.verifySolution(salt, hash, solution, algorithm);
```

The HMAC is computed again with the algorithm the solution names — the one of the captcha when it names none — and
compared in constant time. A wrong number, a wrong salt or another algorithm answer `false`.

## The line a form posts

The browser writes its solution on one line in a field of the form: `<salt>:<hash>:<solution>:<algorithm>`
(`stringifySolution()` of `@blackcube/lockbot`, the `lockbot-security` attribute of `@blackcube/aurelia-lockbot`).

```typescript
const solution = this.captcha.unserializeSolution(contact.captcha);
let isVerified = false;

if (solution !== null) {
    isVerified = await this.captcha.verifySolution(solution.salt, solution.hash, solution.solution, solution.algorithm);
}
```

It answers `{ salt, hash, solution, algorithm }`, or `null` when the line is not a solution: not four parts, an empty
salt or hash, a number that is not made of digits only, an unknown algorithm. The algorithm it answers is always one
`verifySolution()` accepts.

## The algorithm

`Algorithm.SHA1`, `SHA256`, `SHA384`, `SHA512`, or their values `'sha1'`, `'sha256'`, `'sha384'`, `'sha512'`, read
without their case (`'SHA512'` is accepted). Any other name — `'md5'`, the WebCrypto `'SHA-256'` — throws
`Unsupported algorithm: <name>` when the captcha is built, and makes `verifySolution()` answer `false`, with a warning
in the log.

## Extending the captcha

`Captcha` verifies that the work was done. It does not know whether the challenge is one it issued, nor whether it has
already been answered. Three protected methods are there for a class that does; here they do nothing.

| Method | Called | Returning |
|---|---|---|
| `secureSalt(salt): Promise<string>` | when a challenge is generated | the salt sent to the browser |
| `antiReplay(hash): Promise<boolean>` | first, when a solution is verified | `false` to refuse a challenge already answered |
| `preCheckValidity(salt): Promise<boolean>` | after `antiReplay()` | `false` to refuse a salt not issued here, or issued too long ago |

When either check answers `false`, the HMAC is not computed and the solution is refused. `findAlgorithm`,
`computeHash` and `isSameHash` are protected too, for a class that redefines `generateChallenge` or
`verifySolution`.

An application that extends `Captcha` does not import `LockbotModule`: it provides its own class under the `Captcha`
token, and the controllers do not change.

```typescript
@Global()
@Module({
    providers: [
        {
            provide: Captcha,
            useClass: MyCaptcha,
        },
    ],
    exports: [
        Captcha,
    ],
})
export class CaptchaModule {}
```

## Differences with the PHP

One instance serves every request of the application, where the PHP builds its objects for each request.

- `generateChallenge`, `verifySolution` and the three extension points are asynchronous: what an extension keeps (the
  salts already answered) is read through the network.
- The algorithm of a solution is the fourth argument of `verifySolution`. There is no `setAlgorithm`: set on a shared
  instance, it would be the algorithm of another request by the time the hash is computed.
- A range that is not two integers in order throws when the captcha is built, not when a challenge is generated.
- No handler: the routes are the application's.
