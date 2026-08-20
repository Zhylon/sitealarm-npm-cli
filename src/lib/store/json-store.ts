import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

/** Reads and JSON-parses a file. A missing or corrupted file reads as "nothing stored" rather than throwing. */
export async function readJsonFile<T>(path: string): Promise<T | undefined> {
    let raw: string;
    try {
        raw = await readFile(path, 'utf8');
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
    }

    try {
        return JSON.parse(raw) as T;
    } catch {
        return undefined;
    }
}

/** Writes JSON via a temp-file-then-rename swap so a killed process can't leave a half-written file. */
export async function writeJsonFileAtomic(
    path: string,
    data: unknown,
    options: { dirMode?: number; fileMode?: number } = {},
): Promise<void> {
    const directory = dirname(path);
    const dirMode = options.dirMode ?? 0o755;
    const fileMode = options.fileMode ?? 0o644;

    await mkdir(directory, { mode: dirMode, recursive: true });
    await chmod(directory, dirMode).catch(() => {});

    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, { mode: fileMode });
    await rename(temporary, path);
    await chmod(path, fileMode).catch(() => {});
}

/** Removes a file. Returns false rather than throwing when it was already absent. */
export async function deleteJsonFile(path: string): Promise<boolean> {
    try {
        await rm(path);
        return true;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
        throw error;
    }
}
