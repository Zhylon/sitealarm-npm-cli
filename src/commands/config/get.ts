import { Args } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { CONFIG_KEYS, type ConfigKey, readConfig } from '../../lib/store/config-store.js';

interface ConfigGetResult {
    key: ConfigKey;
    value: boolean | string | undefined;
}

export default class ConfigGet extends BaseCommand<typeof ConfigGet> {
    static args = {
        key: Args.string({ description: 'Config key.', options: CONFIG_KEYS, required: true }),
    };
    static description = 'Show a persisted default CLI setting.';
    static enableJsonFlag = true;

    public async run(): Promise<ConfigGetResult> {
        const key = this.args.key as ConfigKey;
        const config = await readConfig();
        const value = key === 'api-url' ? config.apiUrl : config.insecure;

        if (!this.jsonEnabled()) {
            this.log(value === undefined ? `${key} is not set.` : String(value));
        }

        return { key, value };
    }
}
