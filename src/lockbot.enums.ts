/** The hash algorithms a challenge can be built with. The value is the name sent to the client in the challenge and
 * the one `node:crypto` gives to `createHmac` — the `Algorithm` of blackcube/lockbot. */
export enum Algorithm {
    SHA1 = 'sha1',
    SHA256 = 'sha256',
    SHA384 = 'sha384',
    SHA512 = 'sha512',
}

/** The range of the secret number when the options do not give one — the defaults of blackcube/lockbot. */
export enum LockbotDefault {
    MinSecretNumber = 0,
    MaxSecretNumber = 1000000,
}
