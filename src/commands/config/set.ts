import { Args } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { CONFIG_KEYS, type ConfigKey, writeConfigValue } from '../../lib/store/config-store.js';

export default class ConfigSet extends BaseCommand<typeof ConfigSet> {
    static args = {
        key: Args.string({ description: 'Config key.', options: CONFIG_KEYS, required: true }),
        value: Args.string({ description: 'Value to store.', required: true }),
    };
    static description =
        'Persist a default CLI setting so you no longer have to pass it as a flag or env var every time.';
    static examples = [
        '<%= config.bin %> config set api-url https://sitealarm.app/api/v2',
        '<%= config.bin %> config set insecure true',
    ];

    public async run(): Promise<void> {
        const key = this.args.key as ConfigKey;
        const value = key === 'insecure' ? this.parseBoolean(this.args.value) : this.args.value;
        await writeConfigValue(key, value);
        this.log(`Saved ${key} = ${value}`);
    }

    private parseBoolean(input: string): boolean {
        if (input === 'true') return true;
        if (input === 'false') return false;
        this.error(`Expected "true" or "false" for insecure, got "${input}".`, { exit: 2 });
    }
}
