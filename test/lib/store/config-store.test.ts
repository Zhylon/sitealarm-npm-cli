import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { readConfig, unsetConfigValue, writeConfigValue } from '../../../src/lib/store/config-store.js';
import { configDir } from '../../../src/lib/store/paths.js';
import { useIsolatedConfigDir } from '../../helpers/isolated-config-dir.js';

useIsolatedConfigDir();

describe('config-store', () => {
    it('reads an empty config when nothing is stored', async () => {
        expect(await readConfig()).toEqual({});
    });

    it('round-trips api-url', async () => {
        await writeConfigValue('api-url', 'https://sitealarm.test/api/v2');
        expect(await readConfig()).toEqual({ apiUrl: 'https://sitealarm.test/api/v2' });
    });

    it('round-trips insecure', async () => {
        await writeConfigValue('insecure', true);
        expect(await readConfig()).toEqual({ insecure: true });
    });

    it('keeps both values set independently of each other', async () => {
        await writeConfigValue('api-url', 'https://sitealarm.test/api/v2');
        await writeConfigValue('insecure', true);
        expect(await readConfig()).toEqual({ apiUrl: 'https://sitealarm.test/api/v2', insecure: true });
    });

    it('unsets a single value without touching the other', async () => {
        await writeConfigValue('api-url', 'https://sitealarm.test/api/v2');
        await writeConfigValue('insecure', true);
        await unsetConfigValue('api-url');
        expect(await readConfig()).toEqual({ insecure: true });
    });

    it('ignores fields of the wrong type in a hand-edited file rather than crashing', async () => {
        await mkdir(configDir(), { recursive: true });
        await writeFile(join(configDir(), 'config.json'), JSON.stringify({ apiUrl: 123, insecure: 'yes' }));
        expect(await readConfig()).toEqual({});
    });
});
