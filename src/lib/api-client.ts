export class ApiError extends Error {
    public readonly body: unknown;
    public readonly status: number;

    constructor(message: string, status: number, body: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.body = body;
    }
}

export interface ApiClientOptions {
    apiUrl: string;
    /** Skips TLS certificate verification. For trusted local/dev hosts only. */
    insecure?: boolean;
    token?: string;
}

export type QueryParams = Record<string, boolean | number | string | undefined>;

export class ApiClient {
    private readonly baseUrl: string;
    private readonly insecure: boolean;
    private readonly token?: string;

    constructor(options: ApiClientOptions) {
        this.baseUrl = options.apiUrl.endsWith('/') ? options.apiUrl : `${options.apiUrl}/`;
        this.token = options.token;
        this.insecure = options.insecure ?? false;
    }

    async get<T>(path: string, query?: QueryParams): Promise<T> {
        return this.request<T>('GET', path, query);
    }

    async patch<T>(path: string, requestBody: Record<string, unknown>): Promise<T> {
        return this.request<T>('PATCH', path, undefined, requestBody);
    }

    async post<T>(path: string, requestBody: Record<string, unknown>): Promise<T> {
        return this.request<T>('POST', path, undefined, requestBody);
    }

    async delete<T = undefined>(path: string): Promise<T> {
        return this.request<T>('DELETE', path);
    }

    private async request<T>(
        method: string,
        path: string,
        query?: QueryParams,
        requestBody?: Record<string, unknown>,
    ): Promise<T> {
        const url = new URL(path.replace(/^\//, ''), this.baseUrl);
        for (const [key, value] of Object.entries(query ?? {})) {
            if (value !== undefined) url.searchParams.set(key, String(value));
        }

        const headers: Record<string, string> = { Accept: 'application/json' };
        if (this.token) headers.Authorization = `Bearer ${this.token}`;
        if (requestBody !== undefined) headers['Content-Type'] = 'application/json';

        const init: RequestInit = {
            body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
            headers,
            method,
        };

        let response: Response;
        try {
            response = this.insecure
                ? await fetchWithoutCertVerification(url, init)
                : await fetch(url, init);
        } catch (cause) {
            throw new ApiError(`Could not reach ${url.origin}: ${(cause as Error).message}`, 0, undefined);
        }

        const text = await response.text();
        const body: unknown = text ? JSON.parse(text) : undefined;

        if (!response.ok) {
            const message =
                body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
                    ? body.message
                    : `Request failed with status ${response.status}`;
            throw new ApiError(message, response.status, body);
        }

        return body as T;
    }
}

/**
 * Skips TLS certificate verification for one request via the standard Node
 * knob, restoring it immediately after. Scoped this tightly because
 * NODE_TLS_REJECT_UNAUTHORIZED is process-global; a CLI invocation only ever
 * has one request in flight at a time, so this can't race with another call.
 */
async function fetchWithoutCertVerification(url: URL, init: RequestInit): Promise<Response> {
    const previous = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    const restoreWarnings = suppressTlsRejectWarning();
    try {
        return await fetch(url, init);
    } finally {
        restoreWarnings();
        if (previous === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
        else process.env.NODE_TLS_REJECT_UNAUTHORIZED = previous;
    }
}

/**
 * Node prints its own process warning the moment NODE_TLS_REJECT_UNAUTHORIZED
 * is read as '0'. The --insecure flag already tells the user what's
 * happening, so that warning is just noise here. Other warnings (real
 * deprecations, bugs) still print normally — only this one message is
 * dropped, and only for the duration of the insecure request.
 */
function suppressTlsRejectWarning(): () => void {
    const originalListeners = process.listeners('warning');
    process.removeAllListeners('warning');
    process.on('warning', (warning) => {
        if (warning.name === 'Warning' && warning.message.includes('NODE_TLS_REJECT_UNAUTHORIZED')) return;
        for (const listener of originalListeners) listener(warning);
    });
    return () => {
        process.removeAllListeners('warning');
        for (const listener of originalListeners) process.on('warning', listener);
    };
}
