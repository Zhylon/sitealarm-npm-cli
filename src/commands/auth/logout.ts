import { BaseCommand } from '../../lib/base-command.js';
import { deleteStoredToken } from '../../lib/store/credential-store.js';

export default class AuthLogout extends BaseCommand<typeof AuthLogout> {
    static description = 'Remove the API token stored by `auth login`.';

    public async run(): Promise<void> {
        const removed = await deleteStoredToken();
        this.log(removed ? 'Stored token removed.' : 'No stored token was found.');
        if (process.env.SITEALARM_API_TOKEN) {
            this.warn('SITEALARM_API_TOKEN is still set and will continue to authenticate commands.');
        }
    }
}
