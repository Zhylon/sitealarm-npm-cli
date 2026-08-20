import { join } from 'node:path';

import { deleteJsonFile, readJsonFile, writeJsonFileAtomic } from './json-store.js';
import { configDir } from './paths.js';

const CONFIG_FILENAME = 'config.json';

export interface CliConfig {
    apiUrl?: string;
    insecure?: boolean;
}

export const CONFIG_KEYS = ['api-url', 'insecure'] as const;
export type ConfigKey = (typeof CONFIG_KEYS)[number];

function configPath(): string {
    return join(configDir(), CONFIG_FILENAME);
}

function sanitize(raw: unknown): CliConfig {
    if (typeof raw !== 'object' || raw === null) return {};
    const record = raw as Record<string, unknown>;
    const config: CliConfig = {};
    if (typeof record.apiUrl === 'string' && record.apiUrl.length > 0) config.apiUrl = record.apiUrl;
    if (typeof record.insecure === 'boolean') config.insecure = record.insecure;
    return config;
}

export async function readConfig(): Promise<CliConfig> {
    return sanitize(await readJsonFile<CliConfig>(configPath()));
}

export async function writeConfigValue(key: ConfigKey, value: boolean | string): Promise<void> {
    const config = await readConfig();
    if (key === 'api-url') config.apiUrl = value as string;
    else config.insecure = value as boolean;
    await writeJsonFileAtomic(configPath(), config);
}

export async function unsetConfigValue(key: ConfigKey): Promise<void> {
    const config = await readConfig();
    if (key === 'api-url') delete config.apiUrl;
    else delete config.insecure;
    await writeJsonFileAtomic(configPath(), config);
}
