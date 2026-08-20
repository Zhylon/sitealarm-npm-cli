import { afterEach, describe, expect, it } from 'vitest';

import { colorEnabled, paint, statusGlyph } from '../../../src/lib/terminal/style.js';

const ESC = String.fromCharCode(27);

function resetColorEnv(): void {
    delete process.env.NO_COLOR;
    delete process.env.FORCE_COLOR;
}

describe('colorEnabled', () => {
    afterEach(resetColorEnv);

    it('is false when NO_COLOR is set', () => {
        process.env.NO_COLOR = '1';
        expect(colorEnabled()).toBe(false);
    });

    it('is true when FORCE_COLOR is a non-zero value', () => {
        process.env.FORCE_COLOR = '1';
        expect(colorEnabled()).toBe(true);
    });

    it('is false when FORCE_COLOR is "0"', () => {
        process.env.FORCE_COLOR = '0';
        expect(colorEnabled()).toBe(false);
    });

    it('NO_COLOR wins over FORCE_COLOR', () => {
        process.env.NO_COLOR = '1';
        process.env.FORCE_COLOR = '1';
        expect(colorEnabled()).toBe(false);
    });
});

describe('paint', () => {
    afterEach(resetColorEnv);

    it('returns the text unchanged when color is disabled', () => {
        process.env.NO_COLOR = '1';
        expect(paint('green', 'ok')).toBe('ok');
    });

    it('wraps the text in ANSI codes when color is enabled', () => {
        process.env.FORCE_COLOR = '1';
        const result = paint('green', 'ok');
        expect(result).not.toBe('ok');
        expect(result).toContain('ok');
        expect(result.startsWith(ESC)).toBe(true);
    });
});

describe('statusGlyph', () => {
    it('matches known statuses case-insensitively', () => {
        expect(statusGlyph('UP')).toEqual(statusGlyph('up'));
        expect(statusGlyph('up').style).toBe('green');
    });

    it('maps down to a red glyph', () => {
        expect(statusGlyph('down').style).toBe('red');
    });

    it('maps a neutral "not yet checked" status to the muted style, not a warning color', () => {
        expect(statusGlyph('not checked').style).toBe('dim');
        expect(statusGlyph('not_checked').style).toBe('dim');
    });

    it('falls back to the muted style for a status it has never seen before', () => {
        const result = statusGlyph('some-brand-new-status-the-api-just-introduced');
        expect(result.style).toBe('dim');
        expect(result.glyph.length).toBeGreaterThan(0);
    });
});
