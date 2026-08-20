import { humanizeDuration, timeAgo } from '../terminal/format.js';
import { redactFields } from '../terminal/redact.js';
import type { ColumnSpec } from '../terminal/table.js';

export interface HeartbeatAttributes {
    created_at: string;
    enabled: boolean;
    grace: number;
    last_check: null | string;
    last_message: null | string;
    name: string;
    paused_at: null | string;
    period: number;
    ping_url: string;
    short_ping_url: string;
    status: string;
    token: string;
    updated_at: string;
}

export interface HeartbeatResource {
    attributes: HeartbeatAttributes;
    id: string;
    links: { self: { href: string } };
    type: string;
}

// short_ping_url still carries the capability to fake a ping, just via a
// server-side redirect instead of the raw token — equally sensitive.
const SECRET_FIELDS = ['token', 'ping_url', 'short_ping_url'] as const;

/**
 * Redacts a heartbeat's ping-related fields unless `reveal` is true. Anyone
 * holding a ping URL can report the heartbeat on the owner's behalf, so a
 * leaked one keeps a dead service looking alive with no alert raised.
 */
export function redactHeartbeat(heartbeat: HeartbeatResource, reveal: boolean): HeartbeatResource {
    return { ...heartbeat, attributes: redactFields(heartbeat.attributes, SECRET_FIELDS, reveal) };
}

/** A heartbeat's status column, factoring in enabled/paused before its last reported check status. */
export function heartbeatStatus(heartbeat: HeartbeatResource): string {
    if (!heartbeat.attributes.enabled) return 'disabled';
    if (heartbeat.attributes.paused_at) return 'paused';
    return heartbeat.attributes.status;
}

const period: ColumnSpec<HeartbeatResource>['format'] = (value) =>
    typeof value === 'number' ? humanizeDuration(value) : undefined;
const lastCheck: ColumnSpec<HeartbeatResource>['format'] = (value) =>
    typeof value === 'string' ? timeAgo(value) : undefined;

export const HEARTBEAT_COLUMNS: readonly ColumnSpec<HeartbeatResource>[] = [
    { key: 'id' },
    { format: (_value, row) => heartbeatStatus(row), header: 'STATUS', key: 'attributes.status' },
    { header: 'NAME', key: 'attributes.name', maxWidth: 28 },
    { format: period, header: 'PERIOD', key: 'attributes.period' },
    { format: period, header: 'GRACE', key: 'attributes.grace' },
    { format: lastCheck, header: 'LAST CHECK', key: 'attributes.last_check' },
];

/** Shared by `get` — short_ping_url is what you'd actually paste into a job; it's listed but redacted by default like the others. */
export const HEARTBEAT_DETAIL_FIELDS: readonly ColumnSpec<HeartbeatResource>[] = [
    { header: 'ID', key: 'id' },
    { format: (_value, row) => heartbeatStatus(row), header: 'Status', key: 'attributes.status' },
    { header: 'Name', key: 'attributes.name' },
    { format: period, header: 'Period', key: 'attributes.period' },
    { format: period, header: 'Grace', key: 'attributes.grace' },
    { format: lastCheck, header: 'Last Check', key: 'attributes.last_check' },
    { header: 'Last Message', key: 'attributes.last_message' },
    { header: 'Ping URL', key: 'attributes.short_ping_url' },
    { header: 'Created', key: 'attributes.created_at' },
];
