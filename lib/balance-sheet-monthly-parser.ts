// Monthly snapshot helpers, backed by the same BalanceSheet_Final.csv source.

import {
  loadRawRows,
  getBalanceSheetForYear,
  getRecordsForMonth,
  type RawRow,
  type BalanceSheetData,
} from "./financial-parser"

export type MonthlyBSRecord = RawRow

export async function loadMonthlyBSCSV(): Promise<MonthlyBSRecord[]> {
  return loadRawRows()
}

export function getMonthlyYears(recs: MonthlyBSRecord[]): number[] {
  return [...new Set(recs.map(r => r.year))].sort((a, b) => a - b)
}

export function getMonthsForYear(recs: MonthlyBSRecord[], year: number): number[] {
  const months = new Set<number>()
  for (const r of recs) {
    if (r.year === year && r.balance !== 0) months.add(r.month)
  }
  return [...months].sort((a, b) => a - b)
}

// Async helper used internally; kept signature for callers that need sync access
// would have to await loadMonthlyBSCSV first.
export function getBalanceSheetYTD(
  recs: MonthlyBSRecord[],
  year: number,
  throughMonth: number,
): BalanceSheetData {
  // Build FinancialRecord[] from raw rows for (year, throughMonth)
  // (Balance_THB is already cumulative at end of month)
  const byNo: Record<number, { amt: number; group: string }> = {}
  for (const r of recs) {
    if (r.year !== year || r.month !== throughMonth) continue
    const e = byNo[r.no] || { amt: 0, group: r.acctGroup }
    e.amt += r.balance
    byNo[r.no] = e
  }
  const synthetic = Object.entries(byNo).map(([noStr, v]) => {
    const no = parseInt(noStr)
    const cat = no <= 10 ? "Assets" : no <= 16 ? "Liabilities" : no <= 19 ? "Equity"
      : no === 20 || no === 21 ? "Revenue" : "Cost & Expenses"
    return {
      year,
      controlAccount: noStr,
      controlName: "",
      accountCategory: cat,
      accountCategoryTH: cat,
      accountGroup: v.group,
      accountGroupTH: v.group,
      isTotal: false, isSubtotal: false,
      totalAmount: v.amt,
      amountAbs: Math.abs(v.amt),
    }
  })
  return getBalanceSheetForYear(synthetic, year)
}

export const MONTH_NAMES_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
export const MONTH_NAMES_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

// Re-export so existing imports continue to work
export { getRecordsForMonth }
