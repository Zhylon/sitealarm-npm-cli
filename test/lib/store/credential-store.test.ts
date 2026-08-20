import { stat, writeFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { credentialsPath, deleteStoredToken, readStoredToken, writeStoredToken } from '../../../src/lib/store/credential-store.js';
import { useIsolatedConfigDir } from '../../helpers/isolated-config-dir.js';

useIsolatedConfigDir();

describe('credential-store', () => {
    it('reads undefined when nothing is stored', async () => {
        expect(await readStoredToken()).toBeUndefined();
    });

    it('round-trips a token', async () => {
        await writeStoredToken('my-token');
        expect(await readStoredToken()).toBe('my-token');
    });

    it('overwrites a previously stored token', async () => {
        await writeStoredToken('first');
        await writeStoredToken('second');
        expect(await readStoredToken()).toBe('second');
    });

    it('deletes a stored token and reports whether one existed', async () => {
        expect(await deleteStoredToken()).toBe(false);
        await writeStoredToken('my-token');
        expect(await deleteStoredToken()).toBe(true);
        expect(await readStoredToken()).toBeUndefined();
    });

    it('treats a corrupted credentials file as "nothing stored" instead of throwing', async () => {
        await writeStoredToken('placeholder'); // creates the config directory
        await writeFile(credentialsPath(), 'not valid json {{{');
        await expect(readStoredToken()).resolves.toBeUndefined();
    });

    it('writes the credentials file with owner-only permissions', async () => {
        if (process.platform === 'win32') return; // POSIX permission bits don't apply
        await writeStoredToken('my-token');
        const stats = await stat(credentialsPath());
        expect(stats.mode & 0o777).toBe(0o600);
    });
});
