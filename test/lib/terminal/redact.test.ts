import { describe, expect, it } from 'vitest';

import { redactFields } from '../../../src/lib/terminal/redact.js';

describe('redactFields', () => {
    it('replaces the given fields with [REDACTED]', () => {
        const result = redactFields({ a: 'secret', b: 'public' }, ['a'], false);
        expect(result).toEqual({ a: '[REDACTED]', b: 'public' });
    });

    it('leaves everything unchanged when reveal is true', () => {
        const input = { a: 'secret', b: 'public' };
        const result = redactFields(input, ['a'], true);
        expect(result).toBe(input);
    });

    it('does not redact null or undefined values', () => {
        const result = redactFields({ a: null, b: undefined, c: 'x' }, ['a', 'b', 'c'], false);
        expect(result).toEqual({ a: null, b: undefined, c: '[REDACTED]' });
    });

    it('does not mutate the original object', () => {
        const input = { a: 'secret' };
        redactFields(input, ['a'], false);
        expect(input.a).toBe('secret');
    });
});
