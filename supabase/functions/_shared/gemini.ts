// Asks Gemini to read one file. Same timeouts, retries, backup model and low
// "thinking" as read-slip (PR #80), which keeps its own copy because it works.
// One round only: an admin is waiting, and "Read again" starts another.
//
// No Deno code in this file, so Vitest can test it. The caller passes the
// secrets in. Logs contain only statuses and timings: never the key or the file.

export const GEMINI_TIMEOUT_MS = 50_000 // total, including retries
export const GEMINI_ATTEMPT_TIMEOUT_MS = 20_000 // one attempt
export const GEMINI_MAX_ATTEMPTS = 3
const RETRY_STATUSES = [429, 500, 503]

// Used when GEMINI_FALLBACK_MODEL is not set (or is the same as the main model).
// The first one that is not the main model becomes the backup.
export const DEFAULT_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash']

export function pickFallbackModel(model: string, configured?: string | null): string {
  const wanted = configured?.trim()
  if (wanted && wanted !== model) return wanted
  return DEFAULT_FALLBACK_MODELS.find((m) => m !== model) ?? model
}

export const FILE_MAX_BYTES = 5 * 1024 * 1024 // same 5 MB limit as the bucket
const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
}

// The type to send to Gemini: from the download, else from the file ending.
// Returns null if it is not an allowed type.
export function fileMimeType(path: string, blobType?: string | null): string | null {
  if (blobType && Object.values(MIME_TYPES).includes(blobType)) return blobType
  return MIME_TYPES[path.split('.').pop()?.toLowerCase() ?? ''] ?? null
}

// Bytes → base64, in chunks so big files don't overflow the call stack
export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export type GeminiRequest = {
  apiKey: string | undefined
  model: string | undefined
  fallbackModel?: string
  prompt: string
  schema: unknown // the shape Gemini's answer must follow
  base64: string
  mimeType: string
  label: string // for the logs, e.g. 'read-expense'
  // Replaced in tests
  fetchFn?: typeof fetch
  wait?: (ms: number) => Promise<unknown>
}

// Returns Gemini's text answer. Throws an Error whose message is a short, safe code.
export async function askGemini(request: GeminiRequest): Promise<string> {
  const { apiKey, model, prompt, schema, base64, mimeType, label } = request
  const fetchFn = request.fetchFn ?? fetch
  const wait = request.wait ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)))
  if (!apiKey || !model) throw new Error('gemini_not_configured')
  // Used from the second try: the main model may be busy
  const fallbackModel = pickFallbackModel(model, request.fallbackModel)

  const startedAt = Date.now()
  const deadline = startedAt + GEMINI_TIMEOUT_MS
  // Some models may not accept this setting, so it is dropped after a 400
  let lowThinking = true
  let lastError = 'gemini_timeout'

  for (let attempt = 1; attempt <= GEMINI_MAX_ATTEMPTS; attempt++) {
    const remaining = deadline - Date.now()
    if (remaining < 2_000) break // not enough time left for a real attempt
    const useModel = attempt === 1 ? model : fallbackModel
    const attemptStarted = Date.now()
    const note = `(${mimeType}${useModel === model ? '' : ', fallback model'})`

    let res: Response
    try {
      // Key goes in a header, not the URL, so it never shows up in logs
      res = await fetchFn(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(useModel)}:generateContent`,
        {
          method: 'POST',
          signal: AbortSignal.timeout(Math.min(GEMINI_ATTEMPT_TIMEOUT_MS, remaining)),
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [
              { role: 'user', parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: base64 } }] },
            ],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
              responseSchema: schema,
              ...(lowThinking ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
            },
          }),
        },
      )
    } catch (err) {
      const timedOut = err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')
      lastError = timedOut ? 'gemini_timeout' : 'gemini_network_error'
      console.log(`${label} gemini attempt ${attempt}: ${lastError} after ${Date.now() - attemptStarted} ms ${note}`)
      continue // a hang or dropped connection is "busy" too: try again
    }

    console.log(`${label} gemini attempt ${attempt}: HTTP ${res.status} in ${Date.now() - attemptStarted} ms ${note}`)

    if (res.ok) {
      const answer = await res.json()
      const text = answer?.candidates?.[0]?.content?.parts?.[0]?.text
      if (typeof text !== 'string') throw new Error('gemini_empty_response')
      return text
    }

    lastError = `gemini_http_${res.status}`
    await res.body?.cancel() // free the connection
    if (res.status === 400 && lowThinking) {
      lowThinking = false // maybe the thinking setting: try once more without it
      continue
    }
    if (res.status === 404 && useModel !== fallbackModel) continue // model retired: use the backup
    if (!RETRY_STATUSES.includes(res.status)) break // e.g. 403: retrying won't help
    if (attempt < GEMINI_MAX_ATTEMPTS) await wait(1000 * attempt)
  }

  console.log(`${label} gemini gave up after ${Date.now() - startedAt} ms: ${lastError}`)
  throw new Error(lastError)
}
