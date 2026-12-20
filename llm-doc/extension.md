# nestjs-lockbot — Extension

`Captcha` verifies that the work was done, nothing more: it does not know whether it issued the challenge, nor whether the challenge was already answered. A stricter captcha extends it; the controllers do not change.

## Extending Captcha

Three protected asynchronous methods (`src/captcha.ts:108-120`), no-op here:

| Method | Called | Return |
|---|---|---|
| `secureSalt(salt: string): Promise<string>` | in `generateChallenge()`, on the random salt, before the HMAC (`src/captcha.ts:53`) | the salt sent to the browser; it is the key of the HMAC |
| `antiReplay(hash: string): Promise<boolean>` | first in `verifySolution()` (`src/captcha.ts:74`) | `false` refuses a challenge already answered |
| `preCheckValidity(salt: string): Promise<boolean>` | after `antiReplay()` (`src/captcha.ts:74`) | `false` refuses a salt not issued here, or too old |

They are asynchronous because the one instance serves every request: what they keep (salts already answered) lives in a shared store, read through the network. The salt answered by `secureSalt()` travels in the challenge and comes back in the form line: it must not contain `:` (`src/captcha.ts:87`).

The extending class is provided under the `Captcha` token by a global module of the application, in place of `LockbotModule`; the controllers that inject `Captcha` receive it as they are:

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

`useClass` builds the class through the container: its constructor arguments are providers of the application, and it passes `ILockbotOptions` to `super()`.

The tests show each point overridden alone (`src/captcha.spec.ts:51-67`, used at lines 200-215).

## Changing the package

In this order:

1. A change of the contract (HMAC order, line format, JSON of the routes) is made in `blackcube/lockbot` and `@blackcube/lockbot` in the same release; take new challenges from the PHP for `REFERENCE_SOLUTIONS`.
2. Change `src/`.
3. `npm run build && npm test`: every reference challenge stays verified.
4. Document it in the page of `docs/` and the part of `llm-doc/` it belongs to, and in `README.md` if the table of topics changes.

Conventions of the existing code to copy: one exit per method (a result variable, one `return`), explicit comparisons (`=== true`, `=== false`, `!== null`), arrays developed one entry per line, `async/await`, `error: unknown`, a docblock that states the rule.

## Not extensible

| Element | Reason |
|---|---|
| algorithms | the four values of `Algorithm`; the browser side has the same four |
| HMAC order | key = salt, message = number: the browser side depends on it |
| form line | `<salt>:<hash>:<solution>:<algorithm>`, written by the browser side |
| routes | none in the package: the application writes its controllers |
| options after start-up | the fields of `Captcha` are `readonly`; one instance for the application |
