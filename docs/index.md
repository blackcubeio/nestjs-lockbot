# Documentation — @blackcube/nestjs-lockbot

Lockbot is a proof of work captcha. The application picks a secret number, sends its HMAC and the key of that HMAC;
the browser tries the numbers one after the other until its own HMAC is the same, and posts the number it stopped on.
No image, no third party: the price of a form is a few seconds of computation, paid by the browser.

This package is what a NestJS application adds to issue and verify the challenges: the `Captcha` and `LockbotModule`.
It is the port of `blackcube/lockbot` (Yii3): the same challenges, verified the same way. The browser side is
`@blackcube/lockbot` (or `@blackcube/aurelia-lockbot`).

## What this package gives you

```
  NestJS application, with this package                        browser (@blackcube/lockbot)
  GET  route → captcha.generateChallenge() → {algorithm, salt, hash} →  getChallenge(url), solveChallenge(challenge)
  form field  ← <salt>:<hash>:<solution>:<algorithm>                 ←  stringifySolution(solution)
              → captcha.unserializeSolution(), verifySolution()
  POST route → captcha.verifySolution()    → {"captcha": bool}       ←  verifySolution(url, solution)
```

## Contents

| File | Topic |
|---|---|
| [installation.md](installation.md) | Install, the module, the options, the tests |
| [captcha.md](captcha.md) | Generating a challenge, verifying a solution, reading the form line, the algorithm, extending the captcha, the differences with the PHP |
| [routes.md](routes.md) | The routes of the application: the challenge, the form, the verdict |

## When to use what

| You want to… | Use |
|---|---|
| Protect a form | a `GET` route answering `generateChallenge()`; in the route of the form, `unserializeSolution()` then `verifySolution()` |
| A verdict without a form | a `POST` route answering `{ captcha: await verifySolution(…) }` |
| More or less work for the browser | the `maxSecretNumber` option |
| Refuse a challenge answered twice, or not issued here | extend `Captcha`: `antiReplay()`, `preCheckValidity()`, `secureSalt()` |

## Conventions

- **The application routes, the package verifies.** The package declares no route and no controller; the application
  keeps its paths, its guards and its validation.
- **`false` is "not verified".** `verifySolution()` answers a boolean; `unserializeSolution()` answers `null` for a
  line that is not a solution. A wrong solution never throws.
- **The algorithm is named as the client sees it**: `sha1`, `sha256`, `sha384`, `sha512`, read without its case. Any
  other name is refused.
- **One captcha for the application.** `LockbotModule` is global and builds one `Captcha`; nothing in it depends on
  the request.
- **Same numbers as the PHP and the browser.** The tests replay the challenges of `blackcube/lockbot`: see
  [installation.md](installation.md).
