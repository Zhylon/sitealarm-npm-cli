import { Args } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { MONITOR_DETAIL_FIELDS, type MonitorResource } from '../../lib/resources/monitors.js';
import { renderDetails } from '../../lib/terminal/table.js';

export default class MonitorsPause extends BaseCommand<typeof MonitorsPause> {
    static args = {
        id: Args.string({ description: 'Monitor ID.', required: true }),
    };
    static description =
        'Pause a monitor. Idempotent — pausing an already paused monitor succeeds without changing anything.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> monitors pause 3xK6JaeqVJqGR2BlVO'];

    public async run(): Promise<MonitorResource> {
        const monitor = await this.api.patch<MonitorResource>(`monitors/${this.args.id}`, {
            enabled: false,
        });

        if (!this.jsonEnabled()) {
            this.log(`Paused ${monitor.attributes.label}.`);
            this.log(renderDetails(monitor, MONITOR_DETAIL_FIELDS));
        }

        return monitor;
    }
}
