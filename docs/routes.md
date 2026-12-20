# The routes

The package declares no route: the application writes them in its controllers, with its paths, its guards and its
validation. Where `blackcube/lockbot` ships two handlers, here each route is a few lines around the `Captcha`.

```typescript
import { Captcha, type IChallenge } from '@blackcube/nestjs-lockbot';

@Controller()
export class ContactController {
    constructor(
        private readonly captcha: Captcha,
    ) {
    }

    @Get('lockbot/challenge')
    challenge(): Promise<IChallenge> {
        return this.captcha.generateChallenge();
    }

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

| Route | Request | Answer |
|---|---|---|
| the challenge | any | `generateChallenge()`: JSON `{"algorithm": string, "salt": string, "hash": string}` |
| the form | the line `<salt>:<hash>:<solution>:<algorithm>` in a field | what the application decides; the line is read with `unserializeSolution()` |
| the verdict, when the browser asks for one | JSON `{salt, hash, solution, algorithm}` | `{"captcha": bool}` from `verifySolution()` |

## The challenge

Answers `generateChallenge()`. It reads nothing from the request. `@blackcube/lockbot` calls it with `getChallenge(url)`,
`@blackcube/aurelia-lockbot` with its `challengeUrl`.

## The form

The route of the form reads the line with `unserializeSolution()` and verifies it with the algorithm the line names.
A line that is not a solution answers `null`: the form is refused like a wrong solution.

## The verdict

Only when the browser asks for a verdict before sending the form (`verifySolution(url, solution)` of
`@blackcube/lockbot`). The answer of `blackcube/lockbot` is `{"captcha": bool}`, status `200`; a route that answers
the same keeps the browser side unchanged. NestJS answers `201` to a `POST` unless told otherwise: `@HttpCode(200)`.

```typescript
@Post('lockbot/solution')
@HttpCode(200)
async solution(@Body() solution: ISolution): Promise<{ captcha: boolean }> {
    return { captcha: await this.captcha.verifySolution(solution.salt, solution.hash, solution.solution, solution.algorithm) };
}
```

Checking that the body holds a solution (a string salt and hash, a number of digits only) is the job of the
validation of the application.
