import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askGemini, fileMimeType, pickFallbackModel, toBase64 } from './gemini'

const answer = (text: unknown) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 })
const status = (code: number) => new Response('{}', { status: code })

// Runs askGemini against a list of fake answers. Nothing leaves the computer.
async function ask(replies: (Response | Error)[], extra = {}) {
  const calls: { url: string; init: RequestInit }[] = []
  const result = askGemini({
    apiKey: 'fake-key',
    model: 'main-model',
    fallbackModel: 'backup-model',
    prompt: 'Read this',
    schema: {},
    base64: 'AAAA',
    mimeType: 'image/png',
    label: 'test',
    wait: async () => {},
    fetchFn: (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      const reply = replies[calls.length - 1]
      if (reply instanceof Error) throw reply
      return reply
    }) as unknown as typeof fetch,
    ...extra,
  })
  const outcome = await result.then(
    (text) => ({ text }),
    (err: Error) => ({ error: err.message }),
  )
  return { ...outcome, calls }
}

const thinking = (call: { init: RequestInit }) =>
  JSON.parse(String(call.init.body)).generationConfig.thinkingConfig

beforeEach(() => void vi.spyOn(console, 'log').mockImplementation(() => {}))
afterEach(() => vi.restoreAllMocks())

describe('askGemini', () => {
  it('returns the text, with low thinking and the key only in the header', async () => {
    const { text, calls } = await ask([answer('{"a":1}')])
    expect(text).toBe('{"a":1}')
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toContain('main-model')
    expect(calls[0].url).not.toContain('fake-key')
    expect(thinking(calls[0])).toEqual({ thinkingLevel: 'low' })
  })

  it('uses the backup model after a busy answer', async () => {
    const { text, calls } = await ask([status(503), answer('ok')])
    expect(text).toBe('ok')
    expect(calls[1].url).toContain('backup-model')
  })

  it('tries again after a timeout or a lost connection', async () => {
    const { text } = await ask([new DOMException('slow', 'TimeoutError'), new TypeError('offline'), answer('ok')])
    expect(text).toBe('ok')
  })

  it('gives up after three busy answers', async () => {
    const { error, calls } = await ask([status(429), status(500), status(503)])
    expect(error).toBe('gemini_http_503')
    expect(calls).toHaveLength(3)
  })

  it('drops the thinking setting after a 400', async () => {
    const { text, calls } = await ask([status(400), answer('ok')])
    expect(text).toBe('ok')
    expect(thinking(calls[1])).toBeUndefined()
  })

  it('does not repeat a refused key', async () => {
    const { error, calls } = await ask([status(403)])
    expect(error).toBe('gemini_http_403')
    expect(calls).toHaveLength(1)
  })

  it('reports an empty answer and missing secrets', async () => {
    expect((await ask([answer(undefined)])).error).toBe('gemini_empty_response')
    const { error, calls } = await ask([], { apiKey: undefined })
    expect(error).toBe('gemini_not_configured')
    expect(calls).toHaveLength(0)
  })
})

describe('helpers', () => {
  it('picks a backup that is not the main model', () => {
    expect(pickFallbackModel('a', ' b ')).toBe('b')
    expect(pickFallbackModel('gemini-3.5-flash-lite', 'gemini-3.5-flash-lite')).toBe('gemini-3.6-flash')
  })

  it('finds the file type, or refuses it', () => {
    expect(fileMimeType('x/receipt.pdf', '')).toBe('application/pdf')
    expect(fileMimeType('x/receipt.pdf', 'image/png')).toBe('image/png')
    expect(fileMimeType('x/receipt.txt', 'text/plain')).toBeNull()
  })

  it('makes base64 from big files', () => {
    const bytes = new Uint8Array(100_000).fill(65)
    expect(atob(toBase64(bytes))).toHaveLength(100_000)
  })
})
