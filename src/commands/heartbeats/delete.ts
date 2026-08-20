import { Args, Flags } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { promptConfirm } from '../../lib/terminal/prompt.js';

interface DeleteResult {
    deleted: boolean;
    id: string;
}

export default class HeartbeatsDelete extends BaseCommand<typeof HeartbeatsDelete> {
    static args = {
        id: Args.string({ description: 'Heartbeat ID.', required: true }),
    };
    static description = 'Delete a heartbeat. This cannot be undone.';
    static enableJsonFlag = true;
    static examples = ['<%= config.bin %> heartbeats delete 3xK6JaeqVJqGR2BlVO --confirm'];
    static flags = {
        confirm: Flags.boolean({ description: 'Skip the interactive confirmation prompt.' }),
    };

    public async run(): Promise<DeleteResult> {
        if (this.flags.confirm !== true) {
            if (!process.stdin.isTTY) {
                this.error('Refusing to delete without confirmation in a non-interactive shell. Pass --confirm.', {
                    exit: 2,
                });
            }
            const confirmed = await promptConfirm(
                `Delete heartbeat ${this.args.id}? This cannot be undone.`,
            );
            if (!confirmed) this.error('Aborted.', { exit: 2 });
        }

        await this.api.delete(`heartbeats/${this.args.id}`);
        if (!this.jsonEnabled()) this.log(`Deleted heartbeat ${this.args.id}.`);

        return { deleted: true, id: this.args.id };
    }
}
