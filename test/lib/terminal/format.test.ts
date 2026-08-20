import { afterEach, describe, expect, it, vi } from 'vitest';

import { humanizeDuration, joinNames, timeAgo } from '../../../src/lib/terminal/format.js';

describe('humanizeDuration', () => {
    it('returns "0s" for zero', () => {
        expect(humanizeDuration(0)).toBe('0s');
    });

    it('formats seconds and minutes', () => {
        expect(humanizeDuration(65)).toBe('1m 5s');
    });

    it('caps at the default of 2 units, dropping the smallest ones', () => {
        expect(humanizeDuration(3661)).toBe('1h 1m');
    });

    it('shows more units when maxUnits is larger', () => {
        expect(humanizeDuration(90_061, 4)).toBe('1d 1h 1m 1s');
    });

    it('floors fractional seconds', () => {
        expect(humanizeDuration(65.9)).toBe('1m 5s');
    });

    it('treats negative input as zero', () => {
        expect(humanizeDuration(-10)).toBe('0s');
    });
});

describe('timeAgo', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('formats a past timestamp relative to now', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-01T00:10:00Z'));
        expect(timeAgo('2026-01-01T00:00:00Z')).toBe('10m ago');
    });

    it('returns the raw input for an unparseable date', () => {
        expect(timeAgo('not-a-date')).toBe('not-a-date');
    });

    it('returns the raw input for a future date instead of a negative duration', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
        expect(timeAgo('2026-01-01T01:00:00Z')).toBe('2026-01-01T01:00:00Z');
    });
});

describe('joinNames', () => {
    it('joins plain strings', () => {
        expect(joinNames(['a', 'b'])).toBe('a, b');
    });

    it('joins {name} objects', () => {
        expect(joinNames([{ name: 'a' }, { name: 'b' }])).toBe('a, b');
    });

    it('handles a mix of strings and objects, skipping entries without a usable name', () => {
        expect(joinNames(['a', { name: 'b' }, { other: 'x' }, 42])).toBe('a, b');
    });

    it('returns undefined for an empty array', () => {
        expect(joinNames([])).toBeUndefined();
    });

    it('returns undefined for a non-array', () => {
        expect(joinNames(undefined)).toBeUndefined();
        expect(joinNames('not-an-array')).toBeUndefined();
    });
});
