import { type DynamicModule, Module } from '@nestjs/common';
import { Captcha } from './captcha';
import type { ILockbotAsyncOptions, ILockbotOptions } from './lockbot.interfaces';

/**
 * THE CAPTCHA of the application: ONE `Captcha`, built at start-up and global, imported once (the root module) and
 * injected where a form is received. `forRoot` when the options are known, `forRootAsync` when they come from the
 * configuration of the application.
 *
 * An application that extends `Captcha` does not import this module: it provides its own class under the `Captcha`
 * token.
 */
@Module({})
export class LockbotModule {
    static forRoot(options: ILockbotOptions = {}): DynamicModule {
        return LockbotModule.forRootAsync({
            useFactory: (): ILockbotOptions => {
                return options;
            },
        });
    }

    static forRootAsync(options: ILockbotAsyncOptions): DynamicModule {
        return {
            module: LockbotModule,
            global: true,
            imports: options.imports,
            providers: [
                {
                    provide: Captcha,
                    useFactory: async (...args: unknown[]): Promise<Captcha> => {
                        return new Captcha(await options.useFactory(...args));
                    },
                    inject: options.inject,
                },
            ],
            exports: [
                Captcha,
            ],
        };
    }
}
