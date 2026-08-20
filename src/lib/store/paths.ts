import { homedir } from 'node:os';
import { join } from 'node:path';

/** The directory sitealarm's config and credential files live in. */
export function configDir(
    env: Readonly<Record<string, string | undefined>> = process.env,
    platform: NodeJS.Platform = process.platform,
): string {
    if (env.SITEALARM_CONFIG_DIR) return env.SITEALARM_CONFIG_DIR;
    if (platform === 'win32') return join(env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'sitealarm');
    if (env.XDG_CONFIG_HOME) return join(env.XDG_CONFIG_HOME, 'sitealarm');
    return join(homedir(), '.config', 'sitealarm');
}
