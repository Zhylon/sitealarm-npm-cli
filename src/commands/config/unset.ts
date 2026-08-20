import { Args } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { CONFIG_KEYS, type ConfigKey, unsetConfigValue } from '../../lib/store/config-store.js';

export default class ConfigUnset extends BaseCommand<typeof ConfigUnset> {
    static args = {
        key: Args.string({ description: 'Config key.', options: CONFIG_KEYS, required: true }),
    };
    static description = 'Remove a persisted default CLI setting.';

    public async run(): Promise<void> {
        const key = this.args.key as ConfigKey;
        await unsetConfigValue(key);
        this.log(`Cleared ${key}.`);
    }
}
