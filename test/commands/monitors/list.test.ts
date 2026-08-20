import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsolatedConfigDir } from '../../helpers/isolated-config-dir.js';
import { runCommand } from '../../helpers/run-command.js';

function monitorsResponse(overrides: Record<string, unknown> = {}) {
    return {
        data: [
            {
                attributes: {
                    enabled: true,
                    label: 'example.com',
                    latest_run_date: new Date().toISOString(),
                    summarized_check_result: 'up',
                    tags: [],
                    type: 'http',
                    url: 'https://example.com',
                    ...overrides,
                },
                id: 'abc123',
                links: { self: { href: '/api/v2/monitors' } },
                type: 'monitors',
            },
        ],
        links: { next: null, prev: null },
        meta: { path: '', per_page: 25 },
    };
}

function jsonResponse(body: unknown): Response {
    return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' }, status: 200 });
}

useIsolatedConfigDir();

describe('monitors list', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('renders a table by default, with the status glyph and a relative last-check time', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(monitorsResponse())));

        const { stdout } = await runCommand(['monitors', 'list', '--token', 'test-token']);
        expect(stdout).toContain('example.com');
        expect(stdout).toContain('● up');
        expect(stdout).toContain('http');
    });

    it('shows "disabled" instead of the raw check result when the monitor is turned off', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(jsonResponse(monitorsResponse({ enabled: false, summarized_check_result: 'up' }))),
        );

        const { stdout } = await runCommand(['monitors', 'list', '--token', 'test-token']);
        expect(stdout).toContain('disabled');
    });

    it('emits compact JSON with --json, as the raw JSON:API resource array', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(monitorsResponse())));

        const { result, stdout } = await runCommand<unknown[]>(['monitors', 'list', '--token', 'test-token', '--json']);
        expect(Array.isArray(result)).toBe(true);
        expect((result as { id: string }[])[0]!.id).toBe('abc123');
        expect(stdout.trimEnd().split('\n')).toHaveLength(1); // compact, not pretty-printed
    });

    it('prints a friendly message for an empty list', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ data: [], links: {}, meta: {} })));

        const { stdout } = await runCommand(['monitors', 'list', '--token', 'test-token']);
        expect(stdout).toContain('No results.');
    });

    it('surfaces an API error with the mapped exit code', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                new Response(JSON.stringify({ message: 'Unauthenticated.' }), {
                    headers: { 'Content-Type': 'application/json' },
                    status: 401,
                }),
            ),
        );

        const { error } = await runCommand(['monitors', 'list', '--token', 'bad-token']);
        expect(error?.message).toBe('Unauthenticated.');
        expect(error?.oclif?.exit).toBe(4);
    });
});
