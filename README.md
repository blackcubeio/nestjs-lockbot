# @blackcube/nestjs-lockbot

NestJS port of lockbot (`blackcube/lockbot`, PHP): a proof of work captcha. The server gives a challenge
`{ algorithm, salt, hash }` — `hash` is the HMAC of a secret number, written in decimal, keyed by `salt`. The client
finds the number by trying every candidate of the range (`@blackcube/lockbot`, `@blackcube/aurelia-lockbot`), and the
server recomputes the hash with its answer.

The package gives the service of the routes, not the routes: the application keeps its controllers, their paths, their
guards and their validation.

## Installation

```bash
npm install @blackcube/nestjs-lockbot
```

Peer dependency: `@nestjs/common` `^12.1.3`.

## The module

Import `LockbotModule` once, in the root module: it is global, and gives ONE `Captcha` to the application.

```typescript
import { LockbotModule } from '@blackcube/nestjs-lockbot';

@Module({
    imports: [
        LockbotModule.forRoot({
            maxSecretNumber: 500000,
        }),
    ],
})
export class AppModule {}
```

When the options come from the configuration of the application:

```typescript
LockbotModule.forRootAsync({
    imports: [
        ConfigModule,
    ],
    inject: [
        ConfigService,
    ],
    useFactory: (configService: ConfigService): ILockbotOptions => {
        return {
            maxSecretNumber: configService.getOrThrow<number>('lockbot.maxSecretNumber'),
        };
    },
}),
```

| Option | Default | |
|---|---|---|
| `minSecretNumber` | `0` | the lowest secret number of a challenge |
| `maxSecretNumber` | `1000000` | the highest one: the work asked to the client |
| `algorithm` | `'sha256'` | `Algorithm.SHA1`, `SHA256`, `SHA384` or `SHA512`, or its value, read without its case |

An algorithm that is not one of `Algorithm`, or a range that is not two integers in order, throws when the application
starts.

## The routes

```typescript
import { Captcha, type IChallenge } from '@blackcube/nestjs-lockbot';

@Controller()
export class ContactController {
    constructor(
        private readonly captcha: Captcha,
    ) {
    }

    /** The challenge the client asks for: the `challengeUrl` of `@blackcube/aurelia-lockbot`. */
    @Get('lockbot/challenge')
    challenge(): Promise<IChallenge> {
        return this.captcha.generateChallenge();
    }

    /** A form received with its solution, on one line in the `captcha` field. */
    @Post('contact')
    async contact(@Body() contact: Contact): Promise<void> {
        const solution = this.captcha.unserializeSolution(contact.captcha);
        let isHuman = false;

        if (solution !== null) {
            isHuman = await this.captcha.verifySolution(solution.salt, solution.hash, solution.solution, solution.algorithm);
        }
        if (isHuman === false) {
            throw new BadRequestException('Captcha refused');
        }
        // the form is handled here
    }
}
```

| | |
|---|---|
| `generateChallenge()` | a new challenge: `{ algorithm, salt, hash }` |
| `verifySolution(salt, hash, solution, algorithm?)` | `true` when `hash` is the HMAC of `solution` keyed by `salt`, with the algorithm the solution names — the one of the captcha when it names none. An unknown algorithm is `false`, with a warning in the log |
| `unserializeSolution(line)` | the line a form posts, `<salt>:<hash>:<solution>:<algorithm>` (`stringifySolution` of `@blackcube/lockbot`), read as `{ salt, hash, solution, algorithm }` — `null` when it is not a solution |

## Extending the captcha

Three protected methods are the extension points. Here they do nothing.

| | |
|---|---|
| `secureSalt(salt)` | called when a challenge is generated: turns the random salt into the one sent to the client |
| `antiReplay(hash)` | called first when a solution is verified: `false` refuses a challenge that has already been answered |
| `preCheckValidity(salt)` | called after `antiReplay`: `false` refuses a salt this server did not issue, or issued too long ago |

`findAlgorithm`, `computeHash` and `isSameHash` are protected too, for a class that overrides `generateChallenge` or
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

ONE instance serves every request of the application, where the PHP builds its objects for each request.

- `generateChallenge`, `verifySolution` and the three extension points are asynchronous: what an extension keeps (the
  salts already answered) is read through the network.
- The algorithm of a solution is the fourth argument of `verifySolution`. There is no `setAlgorithm`: set on a shared
  instance, it would be the algorithm of another request by the time the hash is computed.
- No handler: the routes are the application's.

## Scripts

```bash
npm run build   # dist/: CommonJS, ES module, declarations
npm test        # the challenges of blackcube/lockbot 1.1.0 replayed, no mock
```
