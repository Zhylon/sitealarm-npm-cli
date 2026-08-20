import { Args } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { MONITOR_DETAIL_FIELDS, type MonitorResource } from '../../lib/resources/monitors.js';
import { renderDetails } from '../../lib/terminal/table.js';

export default class MonitorsStart extends BaseCommand<typeof MonitorsStart> {
    static args = {
        id: Args.string({ description: 'Monitor ID.', required: true }),
    };
    static description =
        'Start (resume) a monitor. Idempotent — starting an already running monitor succeeds without changing anything.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> monitors start 3xK6JaeqVJqGR2BlVO'];

    public async run(): Promise<MonitorResource> {
        // uses_https isn't known without reading the monitor first — an HTTPS
        // monitor needs certificate_health_active re-enabled alongside enabled,
        // or its certificate check silently stays off after a pause/resume.
        const current = await this.api.get<MonitorResource>(`monitors/${this.args.id}`);
        const body: Record<string, boolean> = { enabled: true };
        if (current.attributes.uses_https) body.certificate_health_active = true;

        const monitor = await this.api.patch<MonitorResource>(`monitors/${this.args.id}`, body);

        if (!this.jsonEnabled()) {
            this.log(`Started ${monitor.attributes.label}.`);
            this.log(renderDetails(monitor, MONITOR_DETAIL_FIELDS));
        }

        return monitor;
    }
}
