import { describe, expect, it } from 'vitest';

import { runCommand } from '../helpers/run-command.js';

interface VersionInfo {
    node: string;
    platform: string;
    version: string;
}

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
            version: '1.0.0',
        });
        expect(stdout.trimEnd().split('\n')).toHaveLength(1); // compact, not pretty-printed
    });
});
