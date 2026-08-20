import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { runCommand } from '../helpers/run-command.js';

interface VersionInfo {
    node: string;
    platform: string;
    version: string;
}

// Read from package.json rather than hardcoding, so this doesn't need a
// manual edit (and doesn't silently drift out of sync) on every release.
const packageVersion = (
    JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }
).version;

describe('version', () => {
    it('prints a human-readable line by default', async () => {
        const { error, stdout } = await runCommand(['version']);
        expect(error).toBeUndefined();
        expect(stdout).toContain(process.version.replace(/^v/, ''));
    });

    it('emits compact JSON with --json', async () => {
        const { result, stdout } = await runCommand<VersionInfo>(['version', '--json']);
        expect(result).toEqual({
            node: process.version.replace(/^v/, ''),
            platform: `${process.platform}-${process.arch}`,
            version: packageVersion,
        });
        expect(stdout.trimEnd().split('\n')).toHaveLength(1); // compact, not pretty-printed
    });
});
