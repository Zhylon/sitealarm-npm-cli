import { ApiClient, ApiError } from '../../lib/api-client.js';
import { BaseCommand, DEFAULT_API_URL } from '../../lib/base-command.js';
import { writeStoredToken } from '../../lib/store/credential-store.js';
import { promptSecret } from '../../lib/terminal/prompt.js';

interface CurrentUserResponse {
    data: { attributes: { email: string; name: string } };
}

export default class AuthLogin extends BaseCommand<typeof AuthLogin> {
    static description =
        'Validate and store a Sitealarm API token. Create one in your Sitealarm account settings, then paste it here.';
    static examples = [
        '<%= config.bin %> auth login',
        '<%= config.bin %> auth login --token <token>',
    ];

    public async run(): Promise<void> {
        let token = this.flags.token;

        if (!token) {
            if (!process.stdin.isTTY) {
                this.error(
                    'No token provided. Pass --token, set SITEALARM_API_TOKEN, or run this in an interactive terminal.',
                    { exit: 2 },
                );
            }
            token = await promptSecret('Paste your Sitealarm API token: ');
        }

        if (!token) {
            this.error('No token provided.', { exit: 2 });
        }

        const api = new ApiClient({
            apiUrl: this.flags['api-url'] ?? DEFAULT_API_URL,
            insecure: this.flags.insecure,
            token,
        });
        try {
            const { data: user } = await api.get<CurrentUserResponse>('user');
            await writeStoredToken(token);
            this.log(`Logged in as ${user.attributes.email}.`);
            this.log('Token saved to ~/.config/sitealarm/credentials.json.');
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                this.error('That token was rejected by the API. Check it and try again.', { exit: 4 });
            }
            throw error;
        }
    }
}
