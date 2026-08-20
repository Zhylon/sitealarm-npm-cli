import { describe, expect, it } from 'vitest';

import { heartbeatStatus, type HeartbeatResource, redactHeartbeat } from '../../../src/lib/resources/heartbeats.js';

function heartbeat(overrides: Partial<HeartbeatResource['attributes']>): HeartbeatResource {
    return {
        attributes: {
            created_at: '',
            enabled: true,
            grace: 3600,
            last_check: null,
            last_message: null,
            name: 'test',
            paused_at: null,
            period: 3600,
            ping_url: 'https://sitealarm.app/api/v2/heartbeat/secret-token',
            short_ping_url: 'https://ping.sitealarm.app/e3abc123',
            status: 'up',
            token: 'secret-token',
            updated_at: '',
            ...overrides,
        },
        id: '1',
        links: { self: { href: '' } },
        type: 'heartbeats',
    };
}

describe('heartbeatStatus', () => {
    it('reports "disabled" when not enabled, regardless of paused_at or status', () => {
        const result = heartbeatStatus(heartbeat({ enabled: false, paused_at: '2026-01-01', status: 'up' }));
        expect(result).toBe('disabled');
    });

    it('reports "paused" when enabled but paused_at is set', () => {
        const result = heartbeatStatus(heartbeat({ enabled: true, paused_at: '2026-01-01', status: 'up' }));
        expect(result).toBe('paused');
    });

    it('reports the raw status otherwise', () => {
        expect(heartbeatStatus(heartbeat({ enabled: true, paused_at: null, status: 'check' }))).toBe('check');
    });
});

describe('redactHeartbeat', () => {
    it('redacts token, ping_url, and short_ping_url by default', () => {
        const result = redactHeartbeat(heartbeat({}), false);
        expect(result.attributes.token).toBe('[REDACTED]');
        expect(result.attributes.ping_url).toBe('[REDACTED]');
        expect(result.attributes.short_ping_url).toBe('[REDACTED]');
    });

    it('leaves the fields intact when reveal is true', () => {
        const original = heartbeat({});
        const result = redactHeartbeat(original, true);
        expect(result.attributes.token).toBe(original.attributes.token);
        expect(result.attributes.ping_url).toBe(original.attributes.ping_url);
    });

    it('does not touch unrelated fields', () => {
        const result = redactHeartbeat(heartbeat({ name: 'my-heartbeat' }), false);
        expect(result.attributes.name).toBe('my-heartbeat');
    });
});
