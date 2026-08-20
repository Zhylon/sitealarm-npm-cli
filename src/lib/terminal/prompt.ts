const CTRL_C = String.fromCharCode(3);
const BACKSPACE = String.fromCharCode(127);

/**
 * Reads one line from the terminal without echoing it back, so a pasted
 * token never lands in shell/terminal scrollback. Requires a real TTY;
 * callers should fall back to --token/env in non-interactive contexts.
 */
export async function promptSecret(question: string): Promise<string> {
    return new Promise((resolve, reject) => {
        if (!process.stdin.isTTY) {
            reject(new Error('No TTY available for an interactive prompt.'));
            return;
        }

        process.stdout.write(question);
        process.stdin.resume();
        process.stdin.setEncoding('utf8');
        process.stdin.setRawMode(true);

        let value = '';
        const cleanup = () => {
            process.stdin.setRawMode(false);
            process.stdin.pause();
            process.stdin.removeListener('data', onData);
        };

        function onData(char: string) {
            if (char === CTRL_C) {
                cleanup();
                process.stdout.write('\n');
                process.exit(130);
            } else if (char === '\n' || char === '\r') {
                cleanup();
                process.stdout.write('\n');
                resolve(value);
            } else if (char === BACKSPACE) {
                if (value.length > 0) {
                    value = value.slice(0, -1);
                    process.stdout.write('\b \b');
                }
            } else {
                value += char;
                process.stdout.write('*');
            }
        }

        process.stdin.on('data', onData);
    });
}

/** Asks a yes/no question; defaults to "no" for anything but an explicit y/yes. Requires a real TTY. */
export async function promptConfirm(question: string): Promise<boolean> {
    if (!process.stdin.isTTY) return false;
    const { createInterface } = await import('node:readline/promises');
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
        const answer = await rl.question(`${question} [y/N] `);
        return /^y(es)?$/i.test(answer.trim());
    } finally {
        rl.close();
    }
}
