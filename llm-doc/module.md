# nestjs-lockbot — Module

`LockbotModule` (`src/lockbot.module.ts:14`), `@Module({})` with two static methods.

| Method | Lines | Answers |
|---|---|---|
| `forRoot(options: ILockbotOptions = {}): DynamicModule` | `src/lockbot.module.ts:15-21` | `forRootAsync()` with a factory that answers `options` |
| `forRootAsync(options: ILockbotAsyncOptions): DynamicModule` | `src/lockbot.module.ts:23-41` | the dynamic module below |

The dynamic module (`src/lockbot.module.ts:24-40`):

- `global: true` (line 26): imported once, in the root module; every module of the application can inject `Captcha`.
- `imports: options.imports` (line 27).
- one provider (lines 29-35): token `Captcha`, `useFactory` = `new Captcha(await options.useFactory(...args))`, `inject: options.inject`. One instance for the whole application.
- `exports: [Captcha]` (lines 37-39).

`ILockbotAsyncOptions` (`src/lockbot.interfaces.ts:15-19`): `imports?`, `inject?`, `useFactory` answering `ILockbotOptions` or a promise of it. The options are those of the `Captcha` constructor (see `captcha.md`); an invalid one throws while the application starts.

```typescript
LockbotModule.forRoot({ maxSecretNumber: 500000 })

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
})
```

An application that extends `Captcha` does not import `LockbotModule`: see `extension.md`.

## Tests

`describe('LockbotModule')` (`src/captcha.spec.ts:218-268`): `forRoot` with options (one instance, range and algorithm applied), `forRoot()` with defaults, `forRootAsync` with an async factory. Compiled with `Test.createTestingModule()` of `@nestjs/testing`.
