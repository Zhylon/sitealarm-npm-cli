const DURATION_UNITS: ReadonlyArray<readonly [string, number]> = [
    ['d', 86_400],
    ['h', 3600],
    ['m', 60],
    ['s', 1],
];

/** Formats a duration in seconds as e.g. "2d 4h" or "3m 58s", using at most `maxUnits` components. */
export function humanizeDuration(totalSeconds: number, maxUnits = 2): string {
    let remaining = Math.max(0, Math.floor(totalSeconds));
    const parts: string[] = [];
    for (const [suffix, size] of DURATION_UNITS) {
        const amount = Math.floor(remaining / size);
        remaining %= size;
        if (amount > 0) parts.push(`${amount}${suffix}`);
        if (parts.length === maxUnits) break;
    }
    return parts.length > 0 ? parts.join(' ') : '0s';
}

/** Formats a past timestamp as e.g. "3m 58s ago". Returns the raw input if it doesn't parse as a date. */
export function timeAgo(dateLike: string): string {
    const timestamp = Date.parse(dateLike);
    if (Number.isNaN(timestamp)) return dateLike;
    const elapsedSeconds = (Date.now() - timestamp) / 1000;
    if (elapsedSeconds < 0) return dateLike;
    return `${humanizeDuration(elapsedSeconds)} ago`;
}

/**
 * Joins an array field for display, e.g. a monitor's tags. Tolerates plain
 * strings and {name: string} objects since it's unclear yet which shape
 * every resource uses. Returns undefined for an empty/absent list so it
 * renders as the table's empty-cell marker.
 */
export function joinNames(value: unknown): string | undefined {
    if (!Array.isArray(value)) return undefined;
    const names = value
        .map((item) =>
            typeof item === 'string'
                ? item
                : typeof item === 'object' && item !== null && 'name' in item
                  ? (item as { name: unknown }).name
                  : undefined,
        )
        .filter((name): name is string => typeof name === 'string' && name.length > 0);
    return names.length > 0 ? names.join(', ') : undefined;
}
