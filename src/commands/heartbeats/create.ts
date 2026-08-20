import { readFile } from 'node:fs/promises';

import { Flags } from '@oclif/core';

import { BaseCommand } from '../../lib/base-command.js';
import { HEARTBEAT_DETAIL_FIELDS, type HeartbeatResource, redactHeartbeat } from '../../lib/resources/heartbeats.js';
import { renderDetails } from '../../lib/terminal/table.js';

const MINUTE = 60;
const HOUR = 3600;
const DEFAULT_SECONDS = HOUR;

// 5/10/15/30/60 minutes, then hourly up to 24h.
const VALID_SECONDS = new Set<number>([
    5 * MINUTE,
    10 * MINUTE,
    15 * MINUTE,
    30 * MINUTE,
    60 * MINUTE,
    ...Array.from({ length: 24 }, (_, index) => (index + 1) * HOUR),
]);
const VALID_SECONDS_LIST = [...VALID_SECONDS].join(', ');

export default class HeartbeatsCreate extends BaseCommand<typeof HeartbeatsCreate> {
    static description = 'Create a heartbeat.';
    static enableJsonFlag = true;
    static examples = [
        '<%= config.bin %> heartbeats create --name "Nightly backup"',
        '<%= config.bin %> heartbeats create --name "Nightly backup" --period 1800 --grace 900',
        String.raw`<%= config.bin %> heartbeats create --body '{"name":"Nightly backup","period":3600,"grace":3600}'`,
    ];
    static flags = {
        body: Flags.string({
            description:
                'JSON request body, @file, or - for stdin. --name/--period/--grace override matching fields in it.',
            helpValue: '<json|@file|->',
        }),
        grace: Flags.integer({
            description: `Grace period in seconds before a missed check-in alerts. One of: ${VALID_SECONDS_LIST}. Defaults to 1h.`,
        }),
        name: Flags.string({ description: 'Heartbeat name.' }),
        period: Flags.integer({
            description: `Expected check-in interval in seconds. One of: ${VALID_SECONDS_LIST}. Defaults to 1h.`,
        }),
        'reveal-secrets': Flags.boolean({
            description: 'Show the ping URL and token instead of redacting them.',
        }),
    };

    public async run(): Promise<HeartbeatResource> {
        const body = await this.buildBody();
        const created = await this.api.post<HeartbeatResource>('heartbeats', body);
        const heartbeat = redactHeartbeat(created, this.flags['reveal-secrets'] === true);

        if (!this.jsonEnabled()) {
            this.log(`Created heartbeat ${heartbeat.attributes.name}.`);
            this.log(renderDetails(heartbeat, HEARTBEAT_DETAIL_FIELDS));
        }

        return heartbeat;
    }

    private async buildBody(): Promise<Record<string, unknown>> {
        const body = await this.readBodyFlag();

        if (this.flags.name !== undefined) body.name = this.flags.name;
        if (this.flags.period !== undefined) body.period = this.flags.period;
        if (this.flags.grace !== undefined) body.grace = this.flags.grace;

        body.period ??= DEFAULT_SECONDS;
        body.grace ??= DEFAULT_SECONDS;

        if (typeof body.name !== 'string' || body.name.length === 0) {
            this.error('A heartbeat needs --name (or "name" in --body).', { exit: 2 });
        }

        for (const field of ['period', 'grace'] as const) {
            const value = body[field];
            if (typeof value !== 'number' || !VALID_SECONDS.has(value)) {
                this.error(
                    `--${field} must be one of: ${VALID_SECONDS_LIST} (seconds). Got ${JSON.stringify(value)}.`,
                    { exit: 2 },
                );
            }
        }

        return body;
    }

    private async readBodyFlag(): Promise<Record<string, unknown>> {
        if (this.flags.body === undefined) return {};

        const raw =
            this.flags.body === '-'
                ? await this.readStdin()
                : this.flags.body.startsWith('@')
                  ? await readFile(this.flags.body.slice(1), 'utf8')
                  : this.flags.body;

        let parsed: unknown;
        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            this.error(`--body is not valid JSON: ${(error as Error).message}`, { exit: 2 });
        }

        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            this.error('--body must be a JSON object.', { exit: 2 });
        }

        return parsed as Record<string, unknown>;
    }

    private async readStdin(): Promise<string> {
        const chunks: Buffer[] = [];
        for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
        return Buffer.concat(chunks).toString('utf8');
    }
}
