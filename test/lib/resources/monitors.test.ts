import { describe, expect, it } from 'vitest';

import { type MonitorResource, monitorStatus } from '../../../src/lib/resources/monitors.js';

function monitor(overrides: Partial<MonitorResource['attributes']>): MonitorResource {
    return {
        attributes: {
            check_string: '',
            created_at: '',
            enabled: true,
            http_verb: 'GET',
            label: 'test',
            latest_run_date: '',
            response_time_ms: 0,
            summarized_check_result: 'up',
            tags: [],
            type: 'http',
            url: 'https://example.com',
            uses_https: true,
            verified: true,
            ...overrides,
        },
        id: '1',
        links: { self: { href: '' } },
        type: 'monitors',
    };
}

describe('monitorStatus', () => {
    it('reports the last check result when enabled', () => {
        expect(monitorStatus(monitor({ enabled: true, summarized_check_result: 'up' }))).toBe('up');
        expect(monitorStatus(monitor({ enabled: true, summarized_check_result: 'down' }))).toBe('down');
    });

    it('reports "disabled" regardless of the last check result when not enabled', () => {
        expect(monitorStatus(monitor({ enabled: false, summarized_check_result: 'up' }))).toBe('disabled');
    });
});
