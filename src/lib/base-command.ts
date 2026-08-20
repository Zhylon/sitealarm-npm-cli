import { Command, Flags, type Interfaces, ux } from '@oclif/core';

import { ApiClient, ApiError } from './api-client.js';
import { readConfig } from './store/config-store.js';
import { readStoredToken } from './store/credential-store.js';

export const DEFAULT_API_URL = 'https://sitealarm.app/api/v2';

export const baseFlags = {
    'api-url': Flags.string({
        description: `Sitealarm API base URL. Resolved from --api-url, then SITEALARM_API_URL, then \`sitealarm config set api-url\`, then ${DEFAULT_API_URL}.`,
        env: 'SITEALARM_API_URL',
        helpGroup: 'GLOBAL',
    }),
    insecure: Flags.boolean({
        description: 'Skip TLS certificate verification. For trusted local/dev hosts only.',
        env: 'SITEALARM_INSECURE',
        helpGroup: 'GLOBAL',
    }),
    token: Flags.string({
        description: 'Sitealarm API token. Resolved from --token, then SITEALARM_API_TOKEN, then `sitealarm auth login`.',
        env: 'SITEALARM_API_TOKEN',
        helpGroup: 'GLOBAL',
    }),
};

export type BaseFlags = typeof baseFlags;
type CommandFlags<T extends typeof Command> = Interfaces.InferredFlags<BaseFlags & T['flags']>;
type CommandArgs<T extends typeof Command> = Interfaces.InferredArgs<T['args']>;

/** Maps HTTP status to a small, stable process exit code instead of the raw status. */
const EXIT_CODE_BY_STATUS: Record<number, number> = {
    400: 2,
    401: 4,
    403: 5,
    404: 6,
    409: 8,
    422: 2,
    429: 7,
};

export abstract class BaseCommand<T extends typeof Command> extends Command {
    static baseFlags = baseFlags;

    protected api!: ApiClient;
    protected args!: CommandArgs<T>;
    protected flags!: CommandFlags<T>;

    public async init(): Promise<void> {
        await super.init();
        const { args, flags } = await this.parse({
            args: this.ctor.args,
            baseFlags: (super.ctor as typeof BaseCommand).baseFlags,
            enableJsonFlag: this.ctor.enableJsonFlag,
            flags: this.ctor.flags,
            strict: this.ctor.strict,
        });
        this.args = args as CommandArgs<T>;

        const config = await readConfig();
        const token = flags.token ?? (await readStoredToken());
        const apiUrl = flags['api-url'] ?? config.apiUrl ?? DEFAULT_API_URL;
        const insecure = flags.insecure ?? config.insecure ?? false;

        this.flags = { ...flags, 'api-url': apiUrl, insecure, token } as CommandFlags<T>;
        this.api = new ApiClient({ apiUrl, insecure, token });
    }

    // The base Command's logJson() pretty-prints and colorizes; scripts and
    // agents piping --json output want one compact line instead, matching
    // uptimerobot-cli's convention. this.log() would silently no-op here
    // (it's gated on !jsonEnabled()), so this writes to stdout directly.
    public override logJson(json: unknown): void {
        ux.stdout(JSON.stringify(json));
    }

    protected async catch(
        error: Error & { exitCode?: number; oclif?: { exit?: number } },
    ): Promise<unknown> {
        // Two different code paths read the exit code back out of this error
        // depending on --json: the default catch() below reads `.exitCode`
        // (used when jsonEnabled(), which returns instead of rethrowing), and
        // bin/run.js's top-level handle() reads `.oclif.exit` (used for the
        // non-JSON path, which rethrows past this method). Both must agree.
        const normalized =
            error instanceof ApiError ? new Error(error.message) : error;
        const exitCode =
            error instanceof ApiError
                ? (EXIT_CODE_BY_STATUS[error.status] ?? 1)
                : (error.exitCode ?? error.oclif?.exit ?? 1);

        Object.assign(normalized, { exitCode, oclif: { exit: exitCode } });
        return super.catch(normalized as Error & { exitCode?: number });
    }
}
