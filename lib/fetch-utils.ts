// Robust CSV fetcher with retry, timeout, and error handling

const CSV_CACHE: Record<string, string> = {}

export async function fetchCSVWithRetry(
  url: string,
  { retries = 3, timeout = 30000 } = {}
): Promise<string> {
  // Return from memory cache
  if (CSV_CACHE[url]) return CSV_CACHE[url]

  let lastError: Error | null = null

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeout)

      // Allow browser HTTP cache so repeat loads are instant.
      // CSV files are versioned by deployment URL, no need to bust cache.
      const response = await fetch(url, {
        signal: controller.signal,
      })
      clearTimeout(timer)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} loading ${url}`)
      }

      const text = await response.text()
      if (!text || text.trim().length < 10) {
        throw new Error(`Empty or invalid response from ${url}`)
      }

      CSV_CACHE[url] = text
      return text
    } catch (err: any) {
      lastError = err
      if (attempt < retries) {
        // Exponential backoff: 500ms, 1s, 2s
        await new Promise(r => setTimeout(r, 500 * Math.pow(2, attempt - 1)))
      }
    }
  }

  throw new Error(`Failed to load ${url} after ${retries} attempts: ${lastError?.message}`)
}
