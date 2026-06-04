// Preload all CSV files in parallel after the dashboard is reached.
// Avoid preloading on the login page so the first paint stays fast.
import { loadMasterCSV } from "./csv-parser"
import { loadFinancialCSV } from "./financial-parser"
import { loadInventoryCSV } from "./inventory-parser"
import { loadARAgingCSV } from "./ar-aging-parser"
import { loadTopProductsCSV } from "./top-products-parser"

let preloadPromise: Promise<void> | null = null

export function preloadAllData(): Promise<void> {
  if (!preloadPromise) {
    preloadPromise = Promise.allSettled([
      loadMasterCSV(),
      loadFinancialCSV(),
      loadInventoryCSV(),
      loadARAgingCSV(),
      loadTopProductsCSV(),
    ]).then((results) => {
      const failed = results.filter(r => r.status === "rejected")
      if (failed.length > 0) {
        console.warn(`[Preloader] ${failed.length} dataset(s) failed to load`)
      }
    })
  }
  return preloadPromise
}

// Kick off preloading only when we're not on the login screen.
// Use requestIdleCallback to avoid blocking the initial paint.
if (typeof window !== "undefined") {
  const start = () => {
    if (window.location.pathname.startsWith("/login")) return
    preloadAllData()
  }
  const ric = (window as any).requestIdleCallback as
    | ((cb: () => void, opts?: { timeout: number }) => number)
    | undefined
  if (ric) ric(start, { timeout: 1500 })
  else setTimeout(start, 200)
}
