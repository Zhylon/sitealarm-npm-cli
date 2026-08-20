import { Args } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { MONITOR_DETAIL_FIELDS, type MonitorResource } from '../../lib/resources/monitors.js';
import { renderDetails } from '../../lib/terminal/table.js';

export default class MonitorsGet extends BaseCommand<typeof MonitorsGet> {
    static args = {
        id: Args.string({ description: 'Monitor ID.', required: true }),
    };
    static description = 'Get a monitor by ID.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> monitors get 3xK6JaeqVJqGR2BlVO'];

    public async run(): Promise<MonitorResource> {
        const monitor = await this.api.get<MonitorResource>(`monitors/${this.args.id}`);

        if (!this.jsonEnabled()) this.log(renderDetails(monitor, MONITOR_DETAIL_FIELDS));

        return monitor;
    }
}
