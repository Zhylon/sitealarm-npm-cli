import { joinNames, timeAgo } from '../terminal/format.js';
import type { ColumnSpec } from '../terminal/table.js';

export interface MonitorAttributes {
    check_string: string;
    created_at: string;
    enabled: boolean;
    http_verb: string;
    label: string;
    latest_run_date: string;
    response_time_ms: number;
    summarized_check_result: string;
    tags: unknown;
    type: string;
    url: string;
    uses_https: boolean;
    verified: boolean;
}

export interface MonitorResource {
    attributes: MonitorAttributes;
    id: string;
    links: { self: { href: string } };
    type: string;
}

/** A monitor's status column, factoring in that a disabled monitor still reports its last known check result. */
export function monitorStatus(monitor: MonitorResource): string {
    return monitor.attributes.enabled ? monitor.attributes.summarized_check_result : 'disabled';
}

/** Shared by `get`, `pause`, and `start` so they render a monitor's details identically. */
export const MONITOR_DETAIL_FIELDS: readonly ColumnSpec<MonitorResource>[] = [
    { header: 'ID', key: 'id' },
    {
        format: (_value, row) => monitorStatus(row),
        header: 'Status',
        key: 'attributes.summarized_check_result',
    },
    { header: 'Name', key: 'attributes.label' },
    { header: 'Type', key: 'attributes.type' },
    { header: 'Target', key: 'attributes.url' },
    { header: 'Method', key: 'attributes.http_verb' },
    {
        format: (value) => (typeof value === 'number' ? `${value} ms` : undefined),
        header: 'Response Time',
        key: 'attributes.response_time_ms',
    },
    {
        format: (value) => (value === true ? 'yes' : value === false ? 'no' : undefined),
        header: 'Verified',
        key: 'attributes.verified',
    },
    {
        format: (value) => (typeof value === 'string' ? timeAgo(value) : undefined),
        header: 'Last Check',
        key: 'attributes.latest_run_date',
    },
    { header: 'Created', key: 'attributes.created_at' },
    { format: (value) => joinNames(value), header: 'Tags', key: 'attributes.tags' },
];
