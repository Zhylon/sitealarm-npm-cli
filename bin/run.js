#!/usr/bin/env node

const [major, minor, patch] = process.version.replace(/^v/, '').split('.').map(Number);

const nodeVersionSupported =
    major > 22 || (major === 22 && minor > 12) || (major === 22 && minor === 12 && patch >= 0);

if (!nodeVersionSupported) {
    process.stderr.write(
        `sitealarm requires Node.js 22.12.0 or newer; you are running ${process.version}.\n` +
        'Install a current release from https://nodejs.org/.\n',
    );
    process.exit(1);
}

/**
 * Resolves when a reader closes stdout before the CLI is done writing to it,
 * which is what `| head`, `| head -c`, and `| grep -q` do. Every later write
 * then fails with EPIPE. Without this listener Node reports the stream error
 * as unhandled; with it, the broken pipe is simply the end of the output.
 */
const stdoutClosedEarly = new Promise((resolve) => {
    process.stdout.on('error', (error) => {
        if (error.code === 'EPIPE') resolve();
        else throw error;
    });
});

const { flush, handle, run } = await import('@oclif/core');

/**
 * oclif's flush() waits for a `drain` that a broken pipe never emits, so on
 * EPIPE it never settles. Racing the two keeps the exit path meaningful
 * instead of hanging on a reader that already stopped listening.
 */
const flushOutput = () => Promise.race([flush(), stdoutClosedEarly]);

try {
    await run(process.argv.slice(2), import.meta.url);
    await flushOutput();
} catch (error) {
    await flushOutput();
    await handle(error);
}
