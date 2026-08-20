import { Flags } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { HEARTBEAT_COLUMNS, type HeartbeatResource, redactHeartbeat } from '../../lib/resources/heartbeats.js';
import { renderTable } from '../../lib/terminal/table.js';

interface HeartbeatListResponse {
    data: HeartbeatResource[];
    links: { next: null | string; prev: null | string };
    meta: { path: string; per_page: number };
}

export default class HeartbeatsList extends BaseCommand<typeof HeartbeatsList> {
    static description = 'List all heartbeats.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> heartbeats list'];
    static flags = {
        'reveal-secrets': Flags.boolean({
            description:
                'Show ping URLs and tokens instead of redacting them. Anyone holding a ping URL can report the heartbeat on your behalf.',
        }),
    };

    public async run(): Promise<HeartbeatResource[]> {
        const response = await this.api.get<HeartbeatListResponse>('heartbeats');
        const reveal = this.flags['reveal-secrets'] === true;
        const heartbeats = response.data.map((heartbeat) => redactHeartbeat(heartbeat, reveal));

        if (!this.jsonEnabled()) this.log(renderTable(heartbeats, HEARTBEAT_COLUMNS));

        return heartbeats;
    }
}
