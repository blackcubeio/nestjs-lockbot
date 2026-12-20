import type { FactoryProvider, ModuleMetadata } from '@nestjs/common';
import type { Algorithm } from './lockbot.enums';

/** What the application tells the captcha. Everything has a default: `{}` is a captcha. */
export interface ILockbotOptions {
    /** The lowest secret number of a challenge: 0 by default. */
    minSecretNumber?: number;
    /** The highest secret number of a challenge — the work asked to the client: 1 000 000 by default. */
    maxSecretNumber?: number;
    /** The hash algorithm of the challenges, as an `Algorithm` or as its value (`'sha256'`, the default). */
    algorithm?: Algorithm | string;
}

/** The options built at start-up, from the providers of the application (its configuration). */
export interface ILockbotAsyncOptions {
    imports?: ModuleMetadata['imports'];
    inject?: FactoryProvider['inject'];
    useFactory: FactoryProvider<ILockbotOptions | Promise<ILockbotOptions>>['useFactory'];
}

/** A challenge, as the client receives it: `hash` is the HMAC of the secret number, written in decimal, keyed by
 * `salt`. */
export interface IChallenge {
    algorithm: Algorithm;
    salt: string;
    hash: string;
}

/** The answer of a client: the salt and the hash of its challenge, the number it found, the algorithm it used. */
export interface ISolution {
    salt: string;
    hash: string;
    solution: number;
    algorithm: Algorithm;
}
