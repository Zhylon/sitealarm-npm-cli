import { runCommand as oclifRunCommand } from '@oclif/test';

// @oclif/test's own root auto-detection relies on CommonJS globals
// (require.main) that behave unpredictably under Vitest's ESM test runner,
// so every call pins it to the project root explicitly instead.
const root = process.cwd();

export function runCommand<T>(args: readonly string[] | string): ReturnType<typeof oclifRunCommand<T>> {
    return oclifRunCommand<T>(args as string[], { root });
}
