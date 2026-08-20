import { join } from 'node:path';

import { deleteJsonFile, readJsonFile, writeJsonFileAtomic } from './json-store.js';
import { configDir } from './paths.js';

const CREDENTIALS_FILENAME = 'credentials.json';

interface StoredCredentials {
    token?: string;
}

export function credentialsPath(env: Readonly<Record<string, string | undefined>> = process.env): string {
    return join(configDir(env), CREDENTIALS_FILENAME);
}

export async function readStoredToken(): Promise<string | undefined> {
    const parsed = await readJsonFile<StoredCredentials>(credentialsPath());
    const token = parsed?.token;
    return typeof token === 'string' && token.length > 0 ? token : undefined;
}

export async function writeStoredToken(token: string): Promise<void> {
    await writeJsonFileAtomic(credentialsPath(), { token } satisfies StoredCredentials, {
        dirMode: 0o700,
        fileMode: 0o600,
    });

    if ((await readStoredToken()) !== token) {
        throw new Error('Token could not be read back after saving.');
    }
}

export async function deleteStoredToken(): Promise<boolean> {
    return deleteJsonFile(credentialsPath());
}
