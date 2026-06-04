import { readFileSync, writeFileSync } from 'fs';

// This script zeros out all mock numerical data values in the dashboard components
// while preserving structure, labels, names, colors, and non-numeric fields.

function resetFile(filePath, replacements) {
  let content = readFileSync(filePath, 'utf-8');
  for (const [search, replace] of replacements) {
    if (typeof search === 'string') {
      content = content.split(search).join(replace);
    } else {
      content = content.replace(search, replace);
    }
  }
  writeFileSync(filePath, content, 'utf-8');
  console.log(`[v0] Reset: ${filePath}`);
}

// ============================================================
// 1. SALES MODULE - Zero out all data arrays and objects
// ============================================================

let salesContent = readFileSync('components/sales/sales-module.tsx', 'utf-8');

// Zero out monthly data numbers (sales2024, budget2025, sales2025, cumulative*, variance*)
// Pattern: numbers in data objects - replace numeric values with 0
// We'll use regex to replace numeric values in data object contexts

// Replace all numeric property values in data arrays (but not colors, not string values)
// Strategy: replace specific known patterns

// consolidatedMonthlyData - zero the numbers
salesContent = salesContent.replace(
  /const consolidatedMonthlyData = \[[\s\S]*?\];/,
  `const consolidatedMonthlyData = [
  { month: "Jan", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Feb", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Mar", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Apr", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "May", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Jun", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Jul", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Aug", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Sep", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  { month: "Oct", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
];`
);

// teamMonthlyData - zero numbers for all teams
const teamMonthlyZero = `const teamMonthlyData: Record<string, Array<{ month: string; sales2024: number; budget2025: number; sales2025: number; cumulative2025: number; cumulative2024: number; varianceY: number; varianceB: number }>> = {
  PPA: [
    { month: "Jan", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Feb", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Mar", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Apr", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "May", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jun", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jul", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Aug", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Sep", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Oct", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  ],
  IIE: [
    { month: "Jan", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Feb", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Mar", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Apr", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "May", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jun", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jul", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Aug", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Sep", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Oct", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  ],
  IIS: [
    { month: "Jan", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Feb", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Mar", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Apr", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "May", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jun", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jul", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Aug", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Sep", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Oct", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  ],
  CPC: [
    { month: "Jan", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Feb", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Mar", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Apr", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "May", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jun", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Jul", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Aug", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Sep", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
    { month: "Oct", sales2024: 0, budget2025: 0, sales2025: 0, cumulative2025: 0, cumulative2024: 0, varianceY: 0, varianceB: 0 },
  ],
}`;
salesContent = salesContent.replace(
  /const teamMonthlyData:[\s\S]*?^}/m,
  teamMonthlyZero
);

// teamSummary - zero ytd, budget, y2024
salesContent = salesContent.replace(
  /const teamSummary:[\s\S]*?^}/m,
  `const teamSummary: Record<string, { name: string; ytd: number; budget: number; y2024: number; varY: string; varB: string; color: string; salesPeople: string[]; products: string[] }> = {
  PPA: { name: "PPA", ytd: 0, budget: 0, y2024: 0, varY: "0%", varB: "0%", color: "#3b82f6", salesPeople: ["Kanokwan", "Montida", "Korapin", "Kornvipa"], products: ["PACKAGING", "AUTOMATION", "TAPE & LABEL", "OTHER"] },
  IIE: { name: "IIE", ytd: 0, budget: 0, y2024: 0, varY: "0%", varB: "0%", color: "#10b981", salesPeople: ["Thitiga", "Wichai", "Ratchadaporn"], products: ["KONICA MINOLTA", "FP INTERNATIONAL", "INSTRUMENT SYSTEMS", "OTHER"] },
  IIS: { name: "IIS", ytd: 0, budget: 0, y2024: 0, varY: "0%", varB: "0%", color: "#f59e0b", salesPeople: ["Somchai", "Prasert", "Wanida"], products: ["INSTRUMENTATION", "SERVICE", "OTHER"] },
  CPC: { name: "CPC", ytd: 0, budget: 0, y2024: 0, varY: "0%", varB: "0%", color: "#8b5cf6", salesPeople: ["Pornthip", "Narong"], products: ["CHEMICAL", "PACKAGING", "OTHER"] },
}`
);

// Zero helper for person/product monthly data - replace all y2024: <num>, budget: <num>, y2025: <num>, variance: <num>
salesContent = salesContent.replace(/y2024: -?\d+/g, 'y2024: 0');
salesContent = salesContent.replace(/budget: -?\d+/g, 'budget: 0');
salesContent = salesContent.replace(/y2025: -?\d+/g, 'y2025: 0');
salesContent = salesContent.replace(/variance: -?\d+/g, 'variance: 0');
salesContent = salesContent.replace(/ytd2025: -?\d+/g, 'ytd2025: 0');
salesContent = salesContent.replace(/ytd2024: -?\d+/g, 'ytd2024: 0');
salesContent = salesContent.replace(/varianceY: -?\d+/g, 'varianceY: 0');
salesContent = salesContent.replace(/varianceB: -?\d+/g, 'varianceB: 0');
salesContent = salesContent.replace(/ytdSales: -?\d+/g, 'ytdSales: 0');
salesContent = salesContent.replace(/ytdPurchase: -?\d+/g, 'ytdPurchase: 0');
salesContent = salesContent.replace(/unitsSold: -?\d+/g, 'unitsSold: 0');
salesContent = salesContent.replace(/decActual: -?\d+/g, 'decActual: 0');
salesContent = salesContent.replace(/decBudget: -?\d+/g, 'decBudget: 0');
salesContent = salesContent.replace(/decVar: -?\d+/g, 'decVar: 0');
salesContent = salesContent.replace(/dec2024: -?\d+/g, 'dec2024: 0');
salesContent = salesContent.replace(/dec2024Var: -?\d+/g, 'dec2024Var: 0');
salesContent = salesContent.replace(/budget2025: -?\d+/g, 'budget2025: 0');
salesContent = salesContent.replace(/ytdActual: -?\d+/g, 'ytdActual: 0');
salesContent = salesContent.replace(/ytdBudget: -?\d+/g, 'ytdBudget: 0');
salesContent = salesContent.replace(/ytdVar: -?\d+/g, 'ytdVar: 0');
salesContent = salesContent.replace(/ytd2024Var: -?\d+/g, 'ytd2024Var: 0');

// Consolidated getTeamSummary
salesContent = salesContent.replace(
  /return \{ name: "Consolidated", ytd: \d+, budget: \d+, y2024: \d+, varY: "[^"]*", varB: "[^"]*"/,
  'return { name: "Consolidated", ytd: 0, budget: 0, y2024: 0, varY: "0%", varB: "0%"'
);

// businessUnitSummary
salesContent = salesContent.replace(
  /const businessUnitSummary = \[[\s\S]*?\];/,
  `const businessUnitSummary = [
  { name: "PPA", ytd2025: 0, budget: 0, ytd2024: 0, varianceY: 0, varianceB: 0, color: "#3b82f6" },
  { name: "IIE", ytd2025: 0, budget: 0, ytd2024: 0, varianceY: 0, varianceB: 0, color: "#10b981" },
  { name: "IIS", ytd2025: 0, budget: 0, ytd2024: 0, varianceY: 0, varianceB: 0, color: "#f59e0b" },
  { name: "CPC", ytd2025: 0, budget: 0, ytd2024: 0, varianceY: 0, varianceB: 0, color: "#8b5cf6" },
];`
);

writeFileSync('components/sales/sales-module.tsx', salesContent, 'utf-8');
console.log('[v0] Reset: components/sales/sales-module.tsx');


// ============================================================
// 2. PROFIT & LOSS MODULE
// ============================================================

let plContent = readFileSync('components/profit-loss/profit-loss-module.tsx', 'utf-8');

// Zero monthly data
plContent = plContent.replace(/sales2024: -?\d+/g, 'sales2024: 0');
plContent = plContent.replace(/sales2025: -?\d+/g, 'sales2025: 0');
plContent = plContent.replace(/cogs2024: -?\d+/g, 'cogs2024: 0');
plContent = plContent.replace(/cogs2025: -?\d+/g, 'cogs2025: 0');
plContent = plContent.replace(/expenses2024: -?\d+/g, 'expenses2024: 0');
plContent = plContent.replace(/expenses2025: -?\d+/g, 'expenses2025: 0');
plContent = plContent.replace(/netProfit2024: -?\d+/g, 'netProfit2024: 0');
plContent = plContent.replace(/netProfit2025: -?\d+/g, 'netProfit2025: 0');
plContent = plContent.replace(/grossProfit2024: -?\d+/g, 'grossProfit2024: 0');
plContent = plContent.replace(/grossProfit2025: -?\d+/g, 'grossProfit2025: 0');

// ytdComparison
plContent = plContent.replace(
  /const ytdComparison = \{[\s\S]*?\}/,
  `const ytdComparison = {
  sales2024: 0, sales2025: 0, variance: 0, variancePercent: 0,
  cogs2024: 0, cogs2025: 0,
  grossProfit2024: 0, grossProfit2025: 0, gp2024: 0, gp2025: 0,
  expenses2024: 0, expenses2025: 0,
  netProfit2024: 0, netProfit2025: 0, netProfitMargin2024: 0, netProfitMargin2025: 0,
}`
);

// revenueBreakdown
plContent = plContent.replace(/value: -?\d+, percent: -?\d+/g, 'value: 0, percent: 0');
// expenseBreakdown - same pattern

// Sub-categories
plContent = plContent.replace(/value2024: -?\d+/g, 'value2024: 0');
plContent = plContent.replace(/value2025: -?\d+/g, 'value2025: 0');
plContent = plContent.replace(/percent: -?\d+/g, 'percent: 0');

// taxCalculation
plContent = plContent.replace(
  /const taxCalculation = \{[\s\S]*?\}/,
  `const taxCalculation = {
  sales2024: 0, sales2025: 0,
  cogs2024: 0, cogs2025: 0,
  grossProfit2024: 0, grossProfit2025: 0,
  gp2024: 0, gp2025: 0,
  expenses2024: 0, expenses2025: 0,
  accountableProfit2024: 0, accountableProfit2025: 0,
  taxableProfit2024: 0, taxableProfit2025: 0,
  corporateTax2024: 0, corporateTax2025: 0,
  netTax2024: 0, netTax2025: 0,
}`
);

// P&L inline numbers in JSX table rows
const plInlineNumbers = [
  ['(19,635)', '0'], ['(17,557)', '0'], ['(21,445)', '0'], ['(24,672)', '0'], ['(18,430)', '0'],
  ['(22,045)', '0'], ['(18,267)', '0'], ['(16,958)', '0'], ['(20,900)', '0'], ['(20,241)', '0'],
  ['(14,781)', '0'], ['(4,805)', '0'], ['(4,815)', '0'], ['(1,472)', '0'], ['(1,711)', '0'],
  ['(1,001)', '0'], ['(1,155)', '0'], ['(1,811)', '0'], ['(1,624)', '0'], ['(362)', '0'],
  ['(171)', '0'], ['(159)', '0'], ['(154)', '0'], ['(187)', '0'], ['(191)', '0'],
  ['(5)', '0'], ['(13,926)', '0'], ['(11,422)', '0'], ['(2,504)', '0'],
];
for (const [from, to] of plInlineNumbers) {
  plContent = plContent.split(from).join(to);
}

// Replace remaining inline numbers in P&L table: patterns like >239< >153< >16< etc
// Replace hardcoded P&L summary numbers
plContent = plContent.replace(/>19,635</g, '>0<');
plContent = plContent.replace(/>17,557</g, '>0<');
plContent = plContent.replace(/>5,709</g, '>0<');
plContent = plContent.replace(/>8,827</g, '>0<');
plContent = plContent.replace(/>910</g, '>0<');
plContent = plContent.replace(/>4,013</g, '>0<');

writeFileSync('components/profit-loss/profit-loss-module.tsx', plContent, 'utf-8');
console.log('[v0] Reset: components/profit-loss/profit-loss-module.tsx');


// ============================================================
// 3. BALANCE SHEET MODULE
// ============================================================

let bsContent = readFileSync('components/balance-sheet/balance-sheet-module.tsx', 'utf-8');

// Zero all y2024: <num>, y2025: <num>, change: <num>
bsContent = bsContent.replace(/y2024: -?\d+/g, 'y2024: 0');
bsContent = bsContent.replace(/y2025: -?\d+/g, 'y2025: 0');
bsContent = bsContent.replace(/change: -?\d+/g, 'change: 0');

writeFileSync('components/balance-sheet/balance-sheet-module.tsx', bsContent, 'utf-8');
console.log('[v0] Reset: components/balance-sheet/balance-sheet-module.tsx');


// ============================================================
// 4. INVENTORY AGING MODULE
// ============================================================

let invContent = readFileSync('components/inventory-aging/inventory-aging-module.tsx', 'utf-8');

// executiveKPIs
invContent = invContent.replace(
  /const executiveKPIs = \{[\s\S]*?\}/,
  `const executiveKPIs = {
  totalInventory: 0,
  previousInventory: 0,
  inventoryTurnover: 0,
  previousTurnover: 0,
  daysInventoryOutstanding: 0,
  previousDIO: 0,
  slowMovingValue: 0,
  slowMovingPercentage: 0,
  obsoleteValue: 0,
  obsoletePercentage: 0,
  targetTurnover: 0,
}`
);

// Aging data
invContent = invContent.replace(/amount: -?\d+/g, 'amount: 0');
invContent = invContent.replace(/count: -?\d+/g, 'count: 0');
invContent = invContent.replace(/percentage: -?[\d.]+/g, 'percentage: 0');

// Trend data
invContent = invContent.replace(/inventory: -?\d+/g, 'inventory: 0');
invContent = invContent.replace(/turnover: -?[\d.]+/g, 'turnover: 0');
invContent = invContent.replace(/dio: -?\d+/g, 'dio: 0');

// By Business Unit
invContent = invContent.replace(/value: -?\d+/g, 'value: 0');
invContent = invContent.replace(/aging30: -?\d+/g, 'aging30: 0');
invContent = invContent.replace(/aging60: -?\d+/g, 'aging60: 0');
invContent = invContent.replace(/aging90: -?\d+/g, 'aging90: 0');
invContent = invContent.replace(/aging180: -?\d+/g, 'aging180: 0');
invContent = invContent.replace(/over180: -?\d+/g, 'over180: 0');

// Slow Moving Items
invContent = invContent.replace(/value: -?\d+, days: -?\d+/g, 'value: 0, days: 0');

writeFileSync('components/inventory-aging/inventory-aging-module.tsx', invContent, 'utf-8');
console.log('[v0] Reset: components/inventory-aging/inventory-aging-module.tsx');


// ============================================================
// 5. A/R AGING MODULE (Overview, Teams, Customers)
// ============================================================

// AR Overview
let arOverContent = readFileSync('components/ar-aging/ar-aging-overview.tsx', 'utf-8');

arOverContent = arOverContent.replace(
  /const executiveKPIs = \{[\s\S]*?\}/,
  `const executiveKPIs = {
  totalAR: 0,
  previousAR: 0,
  dso: 0,
  previousDSO: 0,
  targetDSO: 0,
  collectionRate: 0,
  previousCollectionRate: 0,
  overdueAmount: 0,
  overduePercentage: 0,
  badDebtRisk: 0,
  customerCount: 0,
}`
);

arOverContent = arOverContent.replace(/amount: -?\d+/g, 'amount: 0');
arOverContent = arOverContent.replace(/count: -?\d+/g, 'count: 0');
arOverContent = arOverContent.replace(/percentage: -?[\d.]+/g, 'percentage: 0');
arOverContent = arOverContent.replace(/ar: -?\d+/g, 'ar: 0');
arOverContent = arOverContent.replace(/dso: -?\d+/g, 'dso: 0');
arOverContent = arOverContent.replace(/collectionRate: -?[\d.]+/g, 'collectionRate: 0');
arOverContent = arOverContent.replace(/totalAR: -?\d+/g, 'totalAR: 0');
arOverContent = arOverContent.replace(/current: -?\d+/g, 'current: 0');
arOverContent = arOverContent.replace(/overdue: -?\d+/g, 'overdue: 0');

// Top Overdue amounts and days
arOverContent = arOverContent.replace(/amount: -?\d+, days: -?\d+/g, 'amount: 0, days: 0');

writeFileSync('components/ar-aging/ar-aging-overview.tsx', arOverContent, 'utf-8');
console.log('[v0] Reset: components/ar-aging/ar-aging-overview.tsx');


// AR Teams
let arTeamsContent = readFileSync('components/ar-aging/ar-aging-teams.tsx', 'utf-8');
arTeamsContent = arTeamsContent.replace(/totalAR: -?\d+/g, 'totalAR: 0');
arTeamsContent = arTeamsContent.replace(/current: -?\d+/g, 'current: 0');
arTeamsContent = arTeamsContent.replace(/overdue: -?\d+/g, 'overdue: 0');
arTeamsContent = arTeamsContent.replace(/collectionRate: -?[\d.]+/g, 'collectionRate: 0');
arTeamsContent = arTeamsContent.replace(/customers: -?\d+/g, 'customers: 0');

writeFileSync('components/ar-aging/ar-aging-teams.tsx', arTeamsContent, 'utf-8');
console.log('[v0] Reset: components/ar-aging/ar-aging-teams.tsx');


// AR Customers
let arCustContent = readFileSync('components/ar-aging/ar-aging-customers.tsx', 'utf-8');
arCustContent = arCustContent.replace(/amount: -?\d+/g, 'amount: 0');
arCustContent = arCustContent.replace(/overdueDays: -?\d+/g, 'overdueDays: 0');

writeFileSync('components/ar-aging/ar-aging-customers.tsx', arCustContent, 'utf-8');
console.log('[v0] Reset: components/ar-aging/ar-aging-customers.tsx');


// ============================================================
// 6. EXECUTIVE SUMMARY / DASHBOARD
// ============================================================

let dashContent = readFileSync('components/dashboard/dashboard-overview.tsx', 'utf-8');

// salesData arrays - zero the numbers
dashContent = dashContent.replace(/sales2024: -?\d+/g, 'sales2024: 0');
dashContent = dashContent.replace(/sales2025: -?\d+/g, 'sales2025: 0');
dashContent = dashContent.replace(/budget: -?\d+/g, 'budget: 0');
dashContent = dashContent.replace(/cumulative2024: -?\d+/g, 'cumulative2024: 0');
dashContent = dashContent.replace(/cumulative2025: -?\d+/g, 'cumulative2025: 0');

// revenueByBU
dashContent = dashContent.replace(/value: -?\d+, percentage: -?\d+/g, 'value: 0, percentage: 0');

// topProducts
dashContent = dashContent.replace(/sales: -?\d+, growth: -?\d+/g, 'sales: 0, growth: 0');

// sparklineData
dashContent = dashContent.replace(
  /const sparklineData = \[[\s\S]*?\]/,
  `const sparklineData = [
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
  { value: 0 },
]`
);

// Dashboard KPI values
dashContent = dashContent.replace(/const ytdSales2025 = -?\d+/, 'const ytdSales2025 = 0');
dashContent = dashContent.replace(/const ytdSales2024 = -?\d+/, 'const ytdSales2024 = 0');
dashContent = dashContent.replace(/const budgetYTD = -?\d+/, 'const budgetYTD = 0');
dashContent = dashContent.replace(/const salesGrowth = -?[\d.]+/, 'const salesGrowth = 0');
dashContent = dashContent.replace(/const budgetAchievement = -?\d+/, 'const budgetAchievement = 0');
dashContent = dashContent.replace(/const netProfit = -?\d+/, 'const netProfit = 0');
dashContent = dashContent.replace(/const grossProfitPercent = -?\d+/, 'const grossProfitPercent = 0');
dashContent = dashContent.replace(/const netProfitPercent = -?\d+/, 'const netProfitPercent = 0');
dashContent = dashContent.replace(/const accountsReceivable = -?\d+/, 'const accountsReceivable = 0');
dashContent = dashContent.replace(/const inventory = -?\d+/, 'const inventory = 0');

writeFileSync('components/dashboard/dashboard-overview.tsx', dashContent, 'utf-8');
console.log('[v0] Reset: components/dashboard/dashboard-overview.tsx');


console.log('\n[v0] All mock data has been reset to 0 across all modules!');
