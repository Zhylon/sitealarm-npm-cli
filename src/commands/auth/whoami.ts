import { BaseCommand } from '../../lib/base-command.js';

interface CurrentUserResponse {
    data: { attributes: { email: string; name: string } };
}

export default class AuthWhoami extends BaseCommand<typeof AuthWhoami> {
    static description = 'Show the Sitealarm account the current token belongs to.';
    static enableJsonFlag = true;

    public async run(): Promise<CurrentUserResponse['data']['attributes']> {
        if (!this.flags.token) {
            this.error('Not authenticated. Run `sitealarm auth login`.', { exit: 4 });
        }

        const { data } = await this.api.get<CurrentUserResponse>('user');
        if (!this.jsonEnabled()) this.log(`${data.attributes.name} <${data.attributes.email}>`);
        return data.attributes;
    }
}
