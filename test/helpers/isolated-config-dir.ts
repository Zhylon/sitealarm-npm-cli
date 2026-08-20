import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach } from 'vitest';

/**
 * Points SITEALARM_CONFIG_DIR at a fresh temp directory for each test, so
 * tests never read or write the developer's real ~/.config/sitealarm —
 * important for command-level tests, since BaseCommand always reads the
 * config file even when a test passes --token/--api-url explicitly.
 */
export function useIsolatedConfigDir(): void {
    let tempDir: string;

    beforeEach(async () => {
        tempDir = await mkdtemp(join(tmpdir(), 'sitealarm-cli-test-'));
        process.env.SITEALARM_CONFIG_DIR = tempDir;
    });

    afterEach(async () => {
        delete process.env.SITEALARM_CONFIG_DIR;
        await rm(tempDir, { force: true, recursive: true });
    });
}
