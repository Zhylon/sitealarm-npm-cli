import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        // @oclif/test's runCommand() captures output by patching
        // process.stdout.write. Vitest's own console interception (for its
        // "stdout | test name" grouping) sits in front of that and swallows
        // it first, so command-level tests would see an empty stdout without
        // this.
        disableConsoleIntercept: true,
        include: ['test/**/*.test.ts'],
    },
});
