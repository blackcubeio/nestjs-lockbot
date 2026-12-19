import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { Algorithm, LockbotDefault } from './lockbot.enums';
import type { IChallenge, ILockbotOptions, ISolution } from './lockbot.interfaces';

/**
 * PROOF OF WORK CAPTCHA — the port of `Captcha` (`blackcube/lockbot`, `src/Captcha.php`).
 *
 * The challenge is `{ algorithm, salt, hash }` with hash = HMAC(algorithm, message: secret number, key: salt). The
 * client finds the number by trying every candidate of the range; `verifySolution` recomputes the hash with its
 * answer.
 *
 * The three protected methods are the extension points: `secureSalt` when the challenge is generated, then
 * `antiReplay` and `preCheckValidity` before a solution is verified. Here they do nothing.
 *
 * TWO DIFFERENCES WITH THE PHP, both because ONE instance serves every request of the application. Generating and
 * verifying are asynchronous: what an extension keeps (the salts already answered) is read through the network. And
 * the algorithm of a solution is an argument of `verifySolution`, where the PHP sets it on the object first
 * (`setAlgorithm`): set on a shared instance, it would be the algorithm of another request by the time the hash is
 * computed.
 */
export class Captcha {
    protected readonly logger = new Logger(Captcha.name);

    protected readonly minSecretNumber: number;

    protected readonly maxSecretNumber: number;

    protected readonly algorithm: Algorithm;

    /** An algorithm that is not one of `Algorithm`, or a range that is not two integers in order, throws: the
     * application does not start with a captcha that cannot give a challenge. */
    constructor(options: ILockbotOptions = {}) {
        const algorithmName = options.algorithm ?? Algorithm.SHA256;
        const algorithm = this.findAlgorithm(algorithmName);
        const minSecretNumber = options.minSecretNumber ?? LockbotDefault.MinSecretNumber;
        const maxSecretNumber = options.maxSecretNumber ?? LockbotDefault.MaxSecretNumber;

        if (algorithm === undefined) {
            throw new Error(`Unsupported algorithm: ${algorithmName}`);
        }
        if (Number.isSafeInteger(minSecretNumber) === false || Number.isSafeInteger(maxSecretNumber) === false || minSecretNumber > maxSecretNumber) {
            throw new Error(`Secret numbers must be two integers in order, got ${minSecretNumber} and ${maxSecretNumber}`);
        }

        this.algorithm = algorithm;
        this.minSecretNumber = minSecretNumber;
        this.maxSecretNumber = maxSecretNumber;
    }

    async generateChallenge(): Promise<IChallenge> {
        const randomSalt = randomBytes(32).toString('hex');
        const securedSalt = await this.secureSalt(randomSalt);
        const secretNumber = randomInt(this.minSecretNumber, this.maxSecretNumber + 1);

        return {
            algorithm: this.algorithm,
            salt: securedSalt,
            hash: this.computeHash(this.algorithm, securedSalt, secretNumber),
        };
    }

    /**
     * The solution verified with the algorithm it names, the one of the captcha when it names none. An algorithm that
     * is not one of `Algorithm` is no solution: `false`, and a warning in the log — what the solution handler of the
     * PHP answers.
     */
    async verifySolution(salt: string, hash: string, solution: number, algorithm: Algorithm | string = this.algorithm): Promise<boolean> {
        const namedAlgorithm = this.findAlgorithm(algorithm);
        let status = false;

        if (namedAlgorithm === undefined) {
            this.logger.warn(`Lockbot solution refused, unsupported algorithm: ${JSON.stringify(algorithm)}`);
        } else if (await this.antiReplay(hash) === true && await this.preCheckValidity(salt) === true) {
            status = this.isSameHash(this.computeHash(namedAlgorithm, salt, solution), hash);
        }

        return status;
    }

    /**
     * Reads a solution written on one line, as a form field posts it: `<salt>:<hash>:<solution>:<algorithm>` — the
     * `stringifySolution` of `@blackcube/lockbot`. `null` when the line is not a solution: not four parts, empty salt
     * or hash, number that is not a positive integer, unknown algorithm.
     */
    unserializeSolution(serializedSolution: string): ISolution | null {
        const solutionParts = serializedSolution.split(':');
        let solution: ISolution | null = null;

        if (solutionParts.length === 4) {
            const [salt, hash, number, algorithmName] = solutionParts;
            const algorithm = this.findAlgorithm(algorithmName);

            if (salt !== '' && hash !== '' && DIGITS.test(number) === true && algorithm !== undefined) {
                solution = {
                    salt,
                    hash,
                    solution: Number.parseInt(number, 10),
                    algorithm,
                };
            }
        }

        return solution;
    }

    /** Called first when a solution is verified: `false` refuses a challenge that has already been answered. */
    protected async antiReplay(hash: string): Promise<boolean> {
        return true;
    }

    /** Called after `antiReplay`: `false` refuses a salt this server did not issue, or issued too long ago. */
    protected async preCheckValidity(salt: string): Promise<boolean> {
        return true;
    }

    /** Called when a challenge is generated: turns the random salt into the one sent to the client. */
    protected async secureSalt(salt: string): Promise<string> {
        return salt;
    }

    /** The algorithm a name stands for, read without its case: `'SHA256'` is `Algorithm.SHA256`, `'SHA-256'` is none. */
    protected findAlgorithm(algorithmName: string): Algorithm | undefined {
        const normalizedName = String(algorithmName).toLowerCase();

        return Object.values(Algorithm).find((algorithm) => algorithm === normalizedName);
    }

    /** The hash of a challenge: the number written in decimal, keyed by the salt as it is written. */
    protected computeHash(algorithm: Algorithm, salt: string, secretNumber: number): string {
        return createHmac(algorithm, salt).update(String(secretNumber)).digest('hex');
    }

    /** The comparison of the PHP (`hash_equals`): the time it takes does not tell where the two hashes differ. */
    protected isSameHash(expectedHash: string, receivedHash: string): boolean {
        const expected = Buffer.from(expectedHash);
        const received = Buffer.from(receivedHash);

        return expected.length === received.length && timingSafeEqual(expected, received) === true;
    }
}

/** A number as a form posts it: digits, nothing else — the `ctype_digit` of the PHP. */
const DIGITS = /^[0-9]+$/;
