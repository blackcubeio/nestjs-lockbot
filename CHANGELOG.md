# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [1.0.0] - 2026-12-19

Initial release.

- `Captcha`: generates a proof of work challenge `{algorithm, salt, hash}` (`generateChallenge`), verifies a solution
  with the algorithm it names (`verifySolution`), reads back the line a form posts (`unserializeSolution`); `sha1`,
  `sha256`, `sha384`, `sha512`.
- Extension points for a stricter captcha: `secureSalt`, `antiReplay`, `preCheckValidity`.
- `LockbotModule`: one global `Captcha` for the application, `forRoot` or `forRootAsync`.
- Documentation: `docs/` for developers, `llm-doc/` for LLMs, shipped in the package.
- Tested against the reference challenges of `blackcube/lockbot` and the number that solves them, no mock.
