import { BaseCommand } from '../../lib/base-command.js';
import { joinNames, timeAgo } from '../../lib/terminal/format.js';
import { type MonitorResource, monitorStatus } from '../../lib/resources/monitors.js';
import { type ColumnSpec, renderTable } from '../../lib/terminal/table.js';

interface MonitorListResponse {
    data: MonitorResource[];
    links: { next: null | string; prev: null | string };
    meta: { path: string; per_page: number };
}

const COLUMNS: readonly ColumnSpec<MonitorResource>[] = [
    { key: 'id' },
    {
        format: (_value, row) => monitorStatus(row),
        header: 'STATUS',
        key: 'attributes.summarized_check_result',
    },
    { header: 'NAME', key: 'attributes.label', maxWidth: 28 },
    { header: 'TYPE', key: 'attributes.type' },
    { header: 'TARGET', key: 'attributes.url', maxWidth: 40 },
    {
        format: (value) => (typeof value === 'string' ? timeAgo(value) : undefined),
        header: 'LAST CHECK',
        key: 'attributes.latest_run_date',
    },
    { format: (value) => joinNames(value), header: 'TAGS', key: 'attributes.tags', maxWidth: 32 },
];

export default class MonitorsList extends BaseCommand<typeof MonitorsList> {
    static description = 'List all monitors.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> monitors list'];

    public async run(): Promise<MonitorResource[]> {
        const response = await this.api.get<MonitorListResponse>('monitors');
        const monitors = response.data;

        if (!this.jsonEnabled()) this.log(renderTable(monitors, COLUMNS));

        return monitors;
    }
}
