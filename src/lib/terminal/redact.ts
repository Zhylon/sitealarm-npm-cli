const REDACTED = '[REDACTED]';

/**
 * Replaces the given fields with a redaction marker unless `reveal` is true.
 * For capability-bearing values (e.g. a heartbeat ping URL) where holding
 * the raw value lets anyone act on the resource's behalf — not for values
 * that are merely private.
 */
export function redactFields<T extends object>(attributes: T, fields: readonly (keyof T)[], reveal: boolean): T {
    if (reveal) return attributes;
    const copy = { ...attributes } as Record<keyof T, unknown>;
    for (const field of fields) {
        if (copy[field] !== undefined && copy[field] !== null) {
            copy[field] = REDACTED;
        }
    }
    return copy as T;
}
