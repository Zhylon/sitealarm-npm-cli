import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { type ColumnSpec, renderDetails, renderTable } from '../../../src/lib/terminal/table.js';

const ELLIPSIS = String.fromCharCode(0x20_26);
const EM_DASH = String.fromCharCode(0x20_14);

interface Row {
    id: string;
    name: string;
    status: string;
}

beforeEach(() => {
    process.env.NO_COLOR = '1';
});

afterEach(() => {
    delete process.env.NO_COLOR;
});

describe('renderTable', () => {
    it('returns a message for an empty list', () => {
        expect(renderTable([], [{ key: 'id' }])).toBe('No results.');
    });

    it('renders an uppercase, aligned header row', () => {
        const rows: Row[] = [
            { id: '1', name: 'a', status: 'up' },
            { id: '22', name: 'bb', status: 'down' },
        ];
        const columns: ColumnSpec<Row>[] = [{ key: 'id' }, { header: 'STATUS', key: 'status' }, { key: 'name' }];
        const lines = renderTable(rows, columns).split('\n');
        expect(lines[0]).toBe('ID  STATUS  NAME');
    });

    it('gives a status column a colored glyph based on its value', () => {
        const rows: Row[] = [
            { id: '1', name: 'a', status: 'up' },
            { id: '2', name: 'b', status: 'down' },
        ];
        const columns: ColumnSpec<Row>[] = [{ header: 'STATUS', key: 'status' }];
        const lines = renderTable(rows, columns).split('\n');
        expect(lines[1]).toContain('● up');
        expect(lines[2]).toContain('✗ down');
    });

    it('does not glyph-style a column whose header does not end in STATUS', () => {
        const rows = [{ status: 'up' }];
        const lines = renderTable(rows, [{ header: 'LAST STATUS SEEN', key: 'status' }]).split('\n');
        // header ends in "SEEN", not "STATUS", so the raw value passes through unstyled
        expect(lines[1]).toBe('up');
    });

    it('truncates long values with a single ellipsis character', () => {
        const rows = [{ name: 'a very long name indeed', id: '1', status: 'up' }];
        const lines = renderTable(rows, [{ key: 'name', maxWidth: 10 }]).split('\n');
        expect(lines[1]!.endsWith(ELLIPSIS)).toBe(true);
    });

    it('resolves dotted paths into nested objects', () => {
        const rows = [{ nested: { value: 'x' } }];
        const lines = renderTable(rows, [{ header: 'V', key: 'nested.value' }]).split('\n');
        expect(lines[1]).toBe('x');
    });

    it('shows an em dash for missing values', () => {
        const rows = [{ a: undefined }];
        const lines = renderTable(rows, [{ key: 'a' }]).split('\n');
        expect(lines[1]).toBe(EM_DASH);
    });

    it('applies a column format function, passing the whole row', () => {
        const rows = [{ enabled: false, status: 'up' }];
        const columns: ColumnSpec<{ enabled: boolean; status: string }>[] = [
            {
                format: (value, row) => (row.enabled ? value : 'disabled'),
                header: 'STATUS',
                key: 'status',
            },
        ];
        const lines = renderTable(rows, columns).split('\n');
        expect(lines[1]).toContain('disabled');
    });
});

describe('renderDetails', () => {
    it('renders label/value lines with the label first', () => {
        const row = { id: '1', status: 'up' };
        const lines = renderDetails(row, [
            { header: 'ID', key: 'id' },
            { header: 'Status', key: 'status' },
        ]).split('\n');
        expect(lines[0]).toMatch(/^ID\s+1$/);
        expect(lines[1]).toMatch(/^Status\s+● up$/);
    });

    it('returns an empty string for no fields', () => {
        expect(renderDetails({}, [])).toBe('');
    });
});
