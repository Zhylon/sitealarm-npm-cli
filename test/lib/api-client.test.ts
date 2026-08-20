import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiClient, ApiError } from '../../src/lib/api-client.js';

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' }, status });
}

describe('ApiClient', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sends a bearer token and JSON accept header on GET', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2', token: 'my-token' });
        const result = await client.get('widgets');

        expect(result).toEqual({ ok: true });
        const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit & { headers: Record<string, string> }];
        expect(String(url)).toBe('https://example.com/api/v2/widgets');
        expect(init.headers.Authorization).toBe('Bearer my-token');
        expect(init.headers.Accept).toBe('application/json');
        expect(init.method).toBe('GET');
    });

    it('omits the Authorization header when no token is configured', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await client.get('widgets');

        const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit & { headers: Record<string, string> }];
        expect(init.headers.Authorization).toBeUndefined();
    });

    it('sends a JSON body with Content-Type on patch', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ updated: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await client.patch('widgets/1', { enabled: false });

        const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit & { headers: Record<string, string> }];
        expect(init.method).toBe('PATCH');
        expect(init.headers['Content-Type']).toBe('application/json');
        expect(init.body).toBe(JSON.stringify({ enabled: false }));
    });

    it('sends a JSON body on post', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ created: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await client.post('widgets', { name: 'test' });

        const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
        expect(init.method).toBe('POST');
        expect(init.body).toBe(JSON.stringify({ name: 'test' }));
    });

    it('sends DELETE without a body', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await client.delete('widgets/1');

        const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit & { headers: Record<string, string> }];
        expect(init.method).toBe('DELETE');
        expect(init.body).toBeUndefined();
        expect(init.headers['Content-Type']).toBeUndefined();
    });

    it('throws an ApiError with the API message and status on a non-ok response', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ message: 'Not found' }, 404));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await expect(client.get('widgets/1')).rejects.toMatchObject({ message: 'Not found', status: 404 });
    });

    it('falls back to a generic message when the error body has none', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 500));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await expect(client.get('widgets')).rejects.toMatchObject({
            message: 'Request failed with status 500',
            status: 500,
        });
    });

    it('wraps a network failure as an ApiError with status 0', async () => {
        const fetchMock = vi.fn().mockRejectedValue(new Error('fetch failed'));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await expect(client.get('widgets')).rejects.toBeInstanceOf(ApiError);
        await expect(client.get('widgets')).rejects.toMatchObject({ status: 0 });
    });

    it('appends query params, skipping undefined values', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]));
        vi.stubGlobal('fetch', fetchMock);

        const client = new ApiClient({ apiUrl: 'https://example.com/api/v2' });
        await client.get('widgets', { filter: undefined, page: 2 });

        const [url] = fetchMock.mock.calls[0] as [URL];
        expect(String(url)).toBe('https://example.com/api/v2/widgets?page=2');
    });
});
