import { describe, expect, it } from 'vitest';

import { displayWidth, truncateToWidth } from '../../../src/lib/terminal/display-width.js';

const ELLIPSIS = String.fromCharCode(0x20_26);

describe('displayWidth', () => {
    it('counts plain ASCII as 1 column per character', () => {
        expect(displayWidth('abc')).toBe(3);
    });

    it('counts a CJK character as 2 columns', () => {
        expect(displayWidth('中')).toBe(2); // 中
    });

    it('counts an emoji as 2 columns', () => {
        expect(displayWidth('\u{1F600}')).toBe(2); // 😀
    });

    it('counts a mix of narrow and wide characters correctly', () => {
        expect(displayWidth('a中b')).toBe(4);
    });

    it('returns 0 for an empty string', () => {
        expect(displayWidth('')).toBe(0);
    });
});

describe('truncateToWidth', () => {
    it('returns the string unchanged when it already fits', () => {
        expect(truncateToWidth('hello', 10)).toBe('hello');
    });

    it('truncates and appends a single ellipsis character when too long', () => {
        const result = truncateToWidth('hello world', 8);
        expect(result.endsWith(ELLIPSIS)).toBe(true);
        expect(displayWidth(result)).toBeLessThanOrEqual(8);
        expect(result.startsWith('hello w')).toBe(true);
    });

    it('respects wide-character width while truncating', () => {
        const result = truncateToWidth('中中中中', 5); // 4 chars at width 2 each = 8
        expect(result).toBe(`中中${ELLIPSIS}`);
        expect(displayWidth(result)).toBeLessThanOrEqual(5);
    });
});
