export type PaintStyle = 'bold' | 'dim' | 'green' | 'red' | 'yellow';

export interface StatusGlyph {
    glyph: string;
    style: PaintStyle;
}

const ESC = String.fromCharCode(27);
const ANSI_RESET = `${ESC}[0m`;

const ANSI_CODES: Record<PaintStyle, string> = {
    bold: `${ESC}[1m`,
    dim: `${ESC}[2m`,
    green: `${ESC}[32m`,
    red: `${ESC}[31m`,
    yellow: `${ESC}[33m`,
};

const OK: StatusGlyph = { glyph: '\u25CF', style: 'green' }; // ● = filled circle
const BAD: StatusGlyph = { glyph: '\u2717', style: 'red' }; // ✗ = ballot X
const WARN: StatusGlyph = { glyph: '\u25B2', style: 'yellow' }; // ▲ = triangle
const MUTED: StatusGlyph = { glyph: '\u25CC', style: 'dim' }; // ◌ = dotted circle

// Sitealarm's API emits lowercase status strings (summarized_check_result,
// checks[].latest_run_result). Values not listed here still render with
// FALLBACK below — a status column should always look like one, even for a
// value the API introduces after this list was written.
const STATUS_GLYPHS: Record<string, StatusGlyph> = {
    disabled: MUTED,
    down: BAD,
    error: BAD,
    'not checked': MUTED,
    not_checked: MUTED,
    paused: MUTED,
    pending: WARN,
    unknown: MUTED,
    up: OK,
    verified: OK,
    warning: WARN,
};
const FALLBACK: StatusGlyph = MUTED;

export function colorEnabled(): boolean {
    const noColor = process.env.NO_COLOR;
    if (noColor !== undefined && noColor !== '') return false;
    const forceColor = process.env.FORCE_COLOR;
    if (forceColor !== undefined && forceColor !== '') return forceColor !== '0';
    return process.stdout.isTTY === true;
}

export function paint(style: PaintStyle, text: string): string {
    if (!colorEnabled()) return text;
    return `${ANSI_CODES[style]}${text}${ANSI_RESET}`;
}

export function statusGlyph(value: string): StatusGlyph {
    return STATUS_GLYPHS[value.toLowerCase()] ?? FALLBACK;
}
