import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a number value (in '000 Baht) for display:
 * - >= 1,000 ('000) = >= 1M Baht -> "X.X MB"
 * - < 1,000 ('000) = < 1M Baht -> full number with commas
 * - 0 -> "0"
 */
export function formatValue(val: number): string {
  if (val === 0) return "0"
  const abs = Math.abs(val)
  const sign = val < 0 ? "-" : ""
  if (abs >= 1000) {
    const mb = abs / 1000
    return `${sign}${mb % 1 === 0 ? mb.toFixed(0) : mb.toFixed(1)} MB`
  }
  return `${sign}${abs.toLocaleString()}`
}

/**
 * Format actual Baht amount with proper units:
 * - >= 1,000,000 -> "X.XX MB"
 * - < 1,000,000 -> "XXX,XXX ฿"
 * - 0 -> "0 ฿"
 */
export function formatBaht(val: number): string {
  if (val === 0) return "0 ฿"
  const abs = Math.abs(val)
  const sign = val < 0 ? "-" : ""
  if (abs >= 1_000_000) {
    const mb = abs / 1_000_000
    return `${sign}${mb.toFixed(2)} MB`
  }
  return `${sign}${abs.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ฿`
}
