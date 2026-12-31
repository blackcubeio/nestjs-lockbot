# @blackcube/nestjs-lockbot

Proof of work captcha for NestJS: the application issues a challenge, the browser computes its way to the number
behind it, the application verifies it. No image, no third party. The package gives the `Captcha` and the module that
puts it in the application; the routes stay the application's. The NestJS port of `blackcube/lockbot`.

Documentation: [docs/](docs/index.md) for developers, [llm-doc/](llm-doc/index.md) for LLMs — both shipped in the
package.

## Installation

```bash
npm install @blackcube/nestjs-lockbot
```

## Usage

```typescript
@Module({
    imports: [
        LockbotModule.forRoot({ maxSecretNumber: 1000000 }),
    ],
})
export class AppModule {}
```

```typescript
@Get('lockbot/challenge')
challenge(): Promise<IChallenge> {
    return this.captcha.generateChallenge();
}

@Post('contact')
async contact(@Body() contact: Contact): Promise<void> {
    const solution = this.captcha.unserializeSolution(contact.captcha);   // <salt>:<hash>:<solution>:<algorithm>
    let isHuman = false;

    if (solution !== null) {
        isHuman = await this.captcha.verifySolution(solution.salt, solution.hash, solution.solution, solution.algorithm);
    }
    if (isHuman === false) {
        throw new BadRequestException('Captcha refused');
    }
}
```

| Topic | | |
|---|---|---|
| Captcha | `generateChallenge`, `verifySolution`, `unserializeSolution`; extending it; the differences with the PHP | [docs/captcha.md](docs/captcha.md) |
| Routes | the challenge, the form, the verdict: what the controllers of the application answer | [docs/routes.md](docs/routes.md) |

## Related packages

| Package | |
|---|---|
| [`blackcube/lockbot`](https://packagist.org/packages/blackcube/lockbot) ([GitHub](https://github.com/blackcubeio/lockbot)) | the same captcha for a Yii3 application |
| [`blackcube-lockbot`](https://crates.io/crates/blackcube-lockbot) ([GitHub](https://github.com/blackcubeio/rust-lockbot)) | the same captcha for a Rust application, without a web framework |
| [`@blackcube/lockbot`](https://www.npmjs.com/package/@blackcube/lockbot) ([GitHub](https://github.com/blackcubeio/nodejs-lockbot)) | the browser side: a service that solves the challenge |
| [`@blackcube/aurelia-lockbot`](https://www.npmjs.com/package/@blackcube/aurelia-lockbot) ([GitHub](https://github.com/blackcubeio/aurelia-lockbot)) | the browser side for Aurelia 2: an attribute on the form |

## Tests

`npm test`: reference challenges with the number that solves them, the same as `blackcube/lockbot`, no mock. See
[docs/installation.md](docs/installation.md).

## License

BSD-3-Clause, see [LICENSE.md](LICENSE.md).
