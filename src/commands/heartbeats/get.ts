import { Args, Flags } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { HEARTBEAT_DETAIL_FIELDS, type HeartbeatResource, redactHeartbeat } from '../../lib/resources/heartbeats.js';
import { renderDetails } from '../../lib/terminal/table.js';

export default class HeartbeatsGet extends BaseCommand<typeof HeartbeatsGet> {
    static args = {
        id: Args.string({ description: 'Heartbeat ID.', required: true }),
    };
    static description = 'Get a heartbeat by ID.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> heartbeats get 3xK6JaeqVJqGR2BlVO'];
    static flags = {
        'reveal-secrets': Flags.boolean({
            description:
                'Show the ping URL and token instead of redacting them. Anyone holding the ping URL can report the heartbeat on your behalf.',
        }),
    };

    public async run(): Promise<HeartbeatResource> {
        const response = await this.api.get<HeartbeatResource>(`heartbeats/${this.args.id}`);
        const heartbeat = redactHeartbeat(response, this.flags['reveal-secrets'] === true);

        if (!this.jsonEnabled()) this.log(renderDetails(heartbeat, HEARTBEAT_DETAIL_FIELDS));

        return heartbeat;
    }
}
