import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsolatedConfigDir } from '../../helpers/isolated-config-dir.js';
import { runCommand } from '../../helpers/run-command.js';

interface AuthStatusResult {
    authenticated: boolean;
    source: 'env' | 'flag' | 'stored' | null;
}

useIsolatedConfigDir();

describe('auth status / auth login', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        delete process.env.SITEALARM_API_TOKEN;
    });

    it('reports unauthenticated when nothing is configured', async () => {
        const { result } = await runCommand<AuthStatusResult>(['auth', 'status', '--json']);
        expect(result).toEqual({ authenticated: false, source: null });
    });

    it('reports source "env" when SITEALARM_API_TOKEN is set', async () => {
        process.env.SITEALARM_API_TOKEN = 'from-env';
        const { result } = await runCommand<AuthStatusResult>(['auth', 'status', '--json']);
        expect(result).toEqual({ authenticated: true, source: 'env' });
    });

    it('stores a token after successful login, and status then reports it as "stored"', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(JSON.stringify({ data: { attributes: { email: 'test@example.com', name: 'Test' } } }), {
                headers: { 'Content-Type': 'application/json' },
                status: 200,
            }),
        );
        vi.stubGlobal('fetch', fetchMock);

        const login = await runCommand(['auth', 'login', '--token', 'a-real-looking-token']);
        expect(login.error).toBeUndefined();
        expect(login.stdout).toContain('test@example.com');

        const status = await runCommand<AuthStatusResult>(['auth', 'status', '--json']);
        expect(status.result).toEqual({ authenticated: true, source: 'stored' });
    });

    it('rejects a token the API reports as invalid, and does not store it', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'Unauthenticated.' }), {
            headers: { 'Content-Type': 'application/json' },
            status: 401,
        }));
        vi.stubGlobal('fetch', fetchMock);

        const login = await runCommand(['auth', 'login', '--token', 'bad-token']);
        expect(login.error).toBeDefined();

        const status = await runCommand<AuthStatusResult>(['auth', 'status', '--json']);
        expect(status.result).toEqual({ authenticated: false, source: null });
    });
});
