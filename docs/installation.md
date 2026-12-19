# Installation

## npm

```bash
npm install @blackcube/nestjs-lockbot
```

Peer dependency: `@nestjs/common` `^12.1.3`. Nothing else at run time: the captcha runs on `node:crypto`.

```typescript
import { Algorithm, Captcha, LockbotModule, type IChallenge, type ILockbotAsyncOptions, type ILockbotOptions, type ISolution } from '@blackcube/nestjs-lockbot';
```

One entry point, the package root; ES module (`dist/index.es.js`) and CommonJS (`dist/index.cjs`), with their
declarations (`dist/types/`).

## The module

`LockbotModule` is imported once, in the root module. It is global and gives one `Captcha` to the application,
injected where a form is received.

```typescript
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

## Options

| Option | Default | Role |
|---|---|---|
| `minSecretNumber` | `0` | the lowest secret number of a challenge |
| `maxSecretNumber` | `1000000` | the highest one; the browser side has to search up to it |
| `algorithm` | `'sha256'` | the algorithm of the challenges, as an `Algorithm` or its value |

An unknown algorithm, or a range that is not two integers in order, throws when the `Captcha` is built: the
application does not start.

## Routes

The application writes the routes in its controllers: see [routes.md](routes.md).

## Scripts

```bash
npm run build   # dist/: CommonJS, ES module, declarations
npm test        # the reference challenges replayed, no mock
```

## Tests

The tests need no database, no network and no environment variable. The module is compiled with
`@nestjs/testing`.

| Reference | Cases |
|---|---|
| the reference challenges of `blackcube/lockbot` (`tests/Support/ReferenceSolutions.php`) | 3 challenges of `Captcha(0, 50, algorithm)`, `sha1`, `sha256` and `sha512`, with the number WebCrypto found for each one |

The other tests check the rules: another number or another algorithm is refused, the algorithm a solution names is
the one used, a generated challenge has exactly one solution in its range and both ends of the range are drawn, two
challenges differ, the algorithm is read without its case, what does not build, the form line and what it refuses,
the extension points, the module. A reference challenge is a measurement: it is never edited to make a test pass. A
red test means the NestJS no longer agrees with the PHP.
