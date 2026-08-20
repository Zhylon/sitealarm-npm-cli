/**
 * Terminal display width for table layout. Grapheme clusters are the unit of
 * truncation so surrogate pairs, combining marks, and ZWJ sequences are never
 * split; East Asian wide/fullwidth characters and emoji count as two columns.
 */
const graphemeSegmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

// Wide/fullwidth ranges per wcwidth, plus emoji blocks. Code points expressed
// numerically (rather than as regex escapes) so the ranges stay exact and
// unambiguous. 0xFE0F is the variation selector that upgrades a cluster to
// emoji presentation (width 2); it's checked on the cluster's first code
// point, which is sufficient since it always follows the base character.
const WIDE_RANGES: ReadonlyArray<readonly [number, number]> = [
    [0x1100, 0x115f], // Hangul Jamo
    [0x2329, 0x232a], // CJK misc
    [0x2e80, 0xa4cf], // CJK radicals through Yi
    [0xa960, 0xa97f], // Hangul Jamo Extended-A
    [0xac00, 0xd7a3], // Hangul syllables
    [0xf900, 0xfaff], // CJK compatibility ideographs
    [0xfe0f, 0xfe0f], // variation selector-16 (emoji presentation)
    [0xfe10, 0xfe19], // vertical forms
    [0xfe30, 0xfe6f], // CJK compatibility forms
    [0xff00, 0xff60], // fullwidth forms
    [0xffe0, 0xffe6], // fullwidth signs
    [0x1f000, 0x1faff], // emoji blocks
    [0x20000, 0x3fffd], // CJK extensions B+
];

function isWideOrEmoji(segment: string): boolean {
    const codePoint = segment.codePointAt(0);
    if (codePoint === undefined) return false;
    return WIDE_RANGES.some(([start, end]) => codePoint >= start && codePoint <= end);
}

export function displayWidth(text: string): number {
    let width = 0;
    for (const { segment } of graphemeSegmenter.segment(text)) {
        width += isWideOrEmoji(segment) ? 2 : 1;
    }
    return width;
}

export function truncateToWidth(text: string, maxWidth: number): string {
    if (displayWidth(text) <= maxWidth) return text;
    const budget = maxWidth - 1;
    let width = 0;
    let kept = '';
    for (const { segment } of graphemeSegmenter.segment(text)) {
        const segmentWidth = isWideOrEmoji(segment) ? 2 : 1;
        if (width + segmentWidth > budget) break;
        width += segmentWidth;
        kept += segment;
    }
    return kept + String.fromCharCode(0x2026);
}
