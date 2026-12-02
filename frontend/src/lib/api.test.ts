import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api } from './api'

function respond(
  status: number,
  body: string,
  contentType = 'application/json',
) {
  return vi.fn(
    async () =>
      new Response(status === 204 ? null : body, {
        status,
        headers: { 'Content-Type': contentType },
      }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('api request', () => {
  it('sends reads without a Content-Type, so they need no CORS preflight', async () => {
    const fetchMock = respond(200, '[]')
    vi.stubGlobal('fetch', fetchMock)
    await api.food.list()
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.headers).toEqual({})
    expect(init.credentials).toBe('include')
  })

  it('keeps the JSON Content-Type on writes, with or without a body', async () => {
    const fetchMock = respond(200, '{}')
    vi.stubGlobal('fetch', fetchMock)
    await api.auth.logout()
    await api.auth.login({ email: 'a@b.co', password: 'x' })
    for (const call of fetchMock.mock.calls as unknown as Array<
      [string, RequestInit]
    >) {
      expect(call[1].headers).toEqual({ 'Content-Type': 'application/json' })
      expect(call[1].credentials).toBe('include')
    }
  })

  it('resolves an empty 204 response', async () => {
    vi.stubGlobal('fetch', respond(204, ''))
    await expect(api.food.delete(1)).resolves.toBeUndefined()
  })

  it('keeps the real status when an error page is not JSON', async () => {
    vi.stubGlobal(
      'fetch',
      respond(502, '<html>Bad gateway</html>', 'text/html'),
    )
    const error = await api.auth.me().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, code: 'HTTP_ERROR' })
  })

  it('reads the error code from a JSON error body', async () => {
    vi.stubGlobal(
      'fetch',
      respond(401, '{"error":"Unauthorized","code":"UNAUTHORIZED"}'),
    )
    await expect(api.auth.me()).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    })
  })

  it('reports a failed connection as NETWORK_ERROR', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )
    await expect(api.food.list()).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    })
  })

  it('reports a 200 that is not JSON as PARSE_ERROR', async () => {
    vi.stubGlobal('fetch', respond(200, '<html></html>', 'text/html'))
    await expect(api.food.list()).rejects.toMatchObject({
      status: 200,
      code: 'PARSE_ERROR',
    })
  })

  it('lets an aborted request surface as an abort, not a network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('Aborted', 'AbortError')
      }),
    )
    await expect(api.food.list()).rejects.toMatchObject({ name: 'AbortError' })
  })
})
