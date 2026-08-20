import { BaseCommand } from '../../lib/base-command.js';
import { readStoredToken } from '../../lib/store/credential-store.js';

interface AuthStatusResult {
    authenticated: boolean;
    source: 'env' | 'flag' | 'stored' | null;
}

export default class AuthStatus extends BaseCommand<typeof AuthStatus> {
    static description = 'Show whether a token is available and where it comes from.';
    static enableJsonFlag = true;

    public async run(): Promise<AuthStatusResult> {
        const stored = await readStoredToken();
        const flagPassed = this.argv.includes('--token');
        const envSet = Boolean(process.env.SITEALARM_API_TOKEN);

        let source: AuthStatusResult['source'] = null;
        if (flagPassed) source = 'flag';
        else if (envSet) source = 'env';
        else if (stored) source = 'stored';

        const result: AuthStatusResult = { authenticated: source !== null, source };

        if (!this.jsonEnabled()) {
            if (source === 'flag') this.log('Authenticated using --token.');
            else if (source === 'env') this.log('Authenticated using SITEALARM_API_TOKEN.');
            else if (source === 'stored') this.log('Authenticated using the token saved by `auth login`.');
            else this.log('Not authenticated. Run `sitealarm auth login`.');
        }

        return result;
    }
}
