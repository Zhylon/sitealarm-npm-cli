import { displayWidth, truncateToWidth } from './display-width.js';
import { paint, type PaintStyle, statusGlyph } from './style.js';

/**
 * Column definition for renderTable(). Generic over the row shape so any
 * future list command (heartbeats, domain-verification, ...) can describe
 * its own columns without touching the renderer itself.
 */
export interface ColumnSpec<T> {
    /** Derives the cell value from the raw field value and the whole row. */
    format?: (value: unknown, row: T) => unknown;
    /** Header label; defaults to an upper-cased version of the key's last path segment. */
    header?: string;
    /** Dotted-path accessor into the row, e.g. 'attributes.label'. */
    key: string;
    /** Max column width in terminal columns; longer cells are truncated with an ellipsis. */
    maxWidth?: number;
}

const DEFAULT_MAX_WIDTH = 48;
const EMPTY_VALUE = String.fromCharCode(0x2014); // em dash, for missing/undefined cells

interface StyledCell {
    style?: PaintStyle;
    text: string;
}

/**
 * Renders rows as an aligned table with bold headers. Any column whose
 * *header* ends in "STATUS" gets a colored glyph (see style.ts) — checked
 * against the header, not the API field name, since different resources
 * name their status field differently (e.g. Sitealarm's
 * `summarized_check_result` vs. a plain `status`).
 */
export function renderTable<T>(rows: readonly T[], columns: readonly ColumnSpec<T>[]): string {
    if (rows.length === 0) return 'No results.';

    const resolved = columns.map((column) => ({
        format: column.format,
        header: (column.header ?? defaultHeader(lastSegment(column.key))).toUpperCase(),
        key: column.key,
        maxWidth: column.maxWidth ?? DEFAULT_MAX_WIDTH,
    }));

    const cells = rows.map((row) =>
        resolved.map((column) => {
            const value = resolvePath(row, column.key);
            const formatted = column.format ? column.format(value, row) : value;
            const text = truncateToWidth(singleLine(formatValue(formatted)), column.maxWidth);
            return toStyledCell(column.header, text);
        }),
    );

    const headings: StyledCell[] = resolved.map((column) => ({
        style: 'bold',
        text: truncateToWidth(column.header, column.maxWidth),
    }));

    const widths = resolved.map((_, index) =>
        Math.max(displayWidth(headings[index]!.text), ...cells.map((row) => displayWidth(row[index]!.text))),
    );

    return [formatRow(headings, widths), ...cells.map((row) => formatRow(row, widths))].join('\n');
}

/**
 * Renders one row as aligned "Label  value" lines — for a `get`-style
 * command showing a single resource in detail rather than a list. Reuses
 * ColumnSpec so a command can share field definitions with its `list`
 * sibling, or define a richer detail-only set.
 */
export function renderDetails<T>(row: T, fields: readonly ColumnSpec<T>[]): string {
    const resolved = fields.map((field) => ({
        format: field.format,
        header: field.header ?? defaultHeader(lastSegment(field.key)),
        key: field.key,
    }));

    const labelWidth = Math.max(...resolved.map((field) => field.header.length));

    return resolved
        .map((field) => {
            const value = resolvePath(row, field.key);
            const formatted = field.format ? field.format(value, row) : value;
            const cell = toStyledCell(field.header.toUpperCase(), formatValue(formatted));
            const label = paint('bold', field.header.padEnd(labelWidth));
            const text = cell.style === undefined ? cell.text : paint(cell.style, cell.text);
            return `${label}  ${text}`;
        })
        .join('\n');
}

function toStyledCell(header: string, text: string): StyledCell {
    if (!header.endsWith('STATUS')) return { text };
    const status = statusGlyph(text);
    return { style: status.style, text: `${status.glyph} ${text}` };
}

function formatRow(cells: readonly StyledCell[], widths: readonly number[]): string {
    return cells
        .map((cell, index) => {
            const padding = ' '.repeat(Math.max(0, widths[index]! - displayWidth(cell.text)));
            return (cell.style === undefined ? cell.text : paint(cell.style, cell.text)) + padding;
        })
        .join('  ')
        .trimEnd();
}

function resolvePath(row: unknown, path: string): unknown {
    if (!path.includes('.')) return isRecord(row) ? row[path] : undefined;
    return path.split('.').reduce<unknown>((value, segment) => (isRecord(value) ? value[segment] : undefined), row);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function defaultHeader(key: string): string {
    return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
}

function lastSegment(key: string): string {
    const segments = key.split('.');
    return segments[segments.length - 1] ?? key;
}

function singleLine(value: string): string {
    return value.replace(/[\t\r\n]+/g, ' ');
}

function formatValue(value: unknown): string {
    if (value === undefined || value === null) return EMPTY_VALUE;
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
}
