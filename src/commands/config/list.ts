import { BaseCommand } from '../../lib/base-command.js';
import { type CliConfig, readConfig } from '../../lib/store/config-store.js';

export default class ConfigList extends BaseCommand<typeof ConfigList> {
    static description = 'Show all persisted default CLI settings.';
    static enableJsonFlag = true;

    public async run(): Promise<CliConfig> {
        const config = await readConfig();

        if (!this.jsonEnabled()) {
            if (config.apiUrl === undefined && config.insecure === undefined) {
                this.log('No config values set.');
            } else {
                if (config.apiUrl !== undefined) this.log(`api-url\t${config.apiUrl}`);
                if (config.insecure !== undefined) this.log(`insecure\t${config.insecure}`);
            }
        }

        return config;
    }
}
