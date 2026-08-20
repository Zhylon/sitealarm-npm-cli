import { Command, ux } from '@oclif/core';

interface VersionInfo {
    node: string;
    platform: string;
    version: string;
}

export default class Version extends Command {
    static description = 'Show the CLI version, platform, and Node.js runtime.';
    static enableJsonFlag = true;

    public async run(): Promise<VersionInfo> {
        await this.parse(Version);

        const info: VersionInfo = {
            version: this.config.version,
            platform: `${process.platform}-${process.arch}`,
            node: process.version.replace(/^v/, ''),
        };

        if (!this.jsonEnabled()) this.log(`${info.version} ${info.platform} ${info.node}`);
        return info;
    }

    // See BaseCommand.logJson: compact single-line JSON instead of oclif's
    // pretty/colorized default. Version doesn't extend BaseCommand (it needs
    // no API access), so the override is repeated here rather than shared.
    public override logJson(json: unknown): void {
        ux.stdout(JSON.stringify(json));
    }
}
