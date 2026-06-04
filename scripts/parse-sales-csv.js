const resp = await fetch('https://blobs.vusercontent.net/blob/%E0%B8%AA%E0%B9%80%E0%B8%9B%E0%B8%A3%E0%B8%94%E0%B8%8A%E0%B8%B5%E0%B8%95%E0%B9%84%E0%B8%A1%E0%B9%88%E0%B8%A1%E0%B8%B5%E0%B8%8A%E0%B8%B7%E0%B9%88%E0%B8%AD%20-%202025-K3sz6rrN0eXMuKEK58FATDhV9t9Z6K.csv');
const raw = await resp.text();
const lines = raw.split('\n');

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const headers = parseCSVLine(lines[2]);
console.log('Total columns:', headers.length);
console.log('Headers:', headers.map((h, i) => `${i}:${h}`).join(' | '));

const rows = [];
for (let i = 3; i < lines.length; i++) {
  if (!lines[i].trim()) continue;
  const cols = parseCSVLine(lines[i]);
  if (cols.length < 10) continue;
  
  const amount = parseFloat(cols[1]) || 0;
  const totalCost = parseFloat(cols[2]) || 0;
  const totalDiscount = parseFloat(cols[3]) || 0;
  const no = cols[5] || '';
  const customerNo = cols[6] || '';
  const billToName = cols[8] || '';
  const dim2 = cols[32] || '';
  const salesperson = cols[42] || '';
  const sellToName = cols.length > 55 ? (cols[55] || '') : '';
  
  const monthMatch = no.match(/(?:IV|DN|DO)25(\d{2})/);
  const month = monthMatch ? parseInt(monthMatch[1]) : 0;
  const docType = no.match(/^(IV|DN|DO)/)?.[1] || '';
  
  rows.push({ amount, totalCost, totalDiscount, no, customerNo, billToName, sellToName, dim2, salesperson, month, docType });
}

console.log('\nTotal parsed rows:', rows.length);

const salesRows = rows.filter(r => r.docType === 'IV' || r.docType === 'DN');
console.log('Sales rows (IV+DN):', salesRows.length);

// 1. Monthly Sales
const monthlyData = {};
for (let m = 1; m <= 10; m++) monthlyData[m] = { sales: 0, cost: 0, discount: 0, count: 0 };
for (const r of salesRows) {
  if (r.month >= 1 && r.month <= 10) {
    monthlyData[r.month].sales += r.amount;
    monthlyData[r.month].cost += r.totalCost;
    monthlyData[r.month].discount += r.totalDiscount;
    monthlyData[r.month].count++;
  }
}

console.log('\n=== MONTHLY SALES (000 Baht) ===');
let cumSales = 0;
const mn = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
for (let m = 1; m <= 10; m++) {
  const d = monthlyData[m];
  cumSales += d.sales;
  const gp = d.sales > 0 ? ((d.sales - d.cost) / d.sales * 100) : 0;
  console.log(`${mn[m]}: sales=${Math.round(d.sales/1000)}, cost=${Math.round(d.cost/1000)}, GP%=${gp.toFixed(1)}, cumSales=${Math.round(cumSales/1000)}, count=${d.count}`);
}

const totalSales = salesRows.reduce((s, r) => s + r.amount, 0);
const totalCost = salesRows.reduce((s, r) => s + r.totalCost, 0);
const totalDiscount = salesRows.reduce((s, r) => s + r.totalDiscount, 0);
console.log(`\nTOTAL: sales=${Math.round(totalSales/1000)}, cost=${Math.round(totalCost/1000)}, GP=${Math.round((totalSales-totalCost)/1000)}, GP%=${((totalSales-totalCost)/totalSales*100).toFixed(1)}%`);

// 2. Sales by BU
console.log('\n=== SALES BY BU ===');
const buMap = { 'MS-PPA': 'PPA', 'MS-IIES': 'IIE', 'MS-CPCM': 'CPC', 'MS-LCA': 'LCA' };
const byBU = {};
for (const r of salesRows) {
  const bu = buMap[r.dim2] || r.dim2 || 'Other';
  if (!byBU[bu]) byBU[bu] = { sales: 0, cost: 0, count: 0, monthly: {} };
  byBU[bu].sales += r.amount;
  byBU[bu].cost += r.totalCost;
  byBU[bu].count++;
  if (!byBU[bu].monthly[r.month]) byBU[bu].monthly[r.month] = { sales: 0, cost: 0 };
  byBU[bu].monthly[r.month].sales += r.amount;
  byBU[bu].monthly[r.month].cost += r.totalCost;
}

for (const [bu, data] of Object.entries(byBU).sort((a, b) => b[1].sales - a[1].sales)) {
  const pct = (data.sales / totalSales * 100).toFixed(1);
  console.log(`${bu}: sales=${Math.round(data.sales/1000)}, pct=${pct}%, count=${data.count}`);
}

// 3. BU Monthly
console.log('\n=== BU MONTHLY (000 Baht) ===');
for (const [bu, data] of Object.entries(byBU).sort((a, b) => b[1].sales - a[1].sales)) {
  let cum = 0;
  const monthVals = [];
  for (let m = 1; m <= 10; m++) {
    const md = data.monthly[m] || { sales: 0 };
    cum += md.sales;
    monthVals.push(`${mn[m]}:${Math.round(md.sales/1000)}(cum:${Math.round(cum/1000)})`);
  }
  console.log(`${bu}: ${monthVals.join(', ')}`);
}

// 4. Top 10 Customers
console.log('\n=== TOP 10 CUSTOMERS ===');
const byCustomer = {};
for (const r of salesRows) {
  const key = r.customerNo;
  if (!byCustomer[key]) byCustomer[key] = { sales: 0, cost: 0, name: r.sellToName || r.billToName, count: 0 };
  byCustomer[key].sales += r.amount;
  byCustomer[key].cost += r.totalCost;
  byCustomer[key].count++;
}
const topCustomers = Object.entries(byCustomer).sort((a, b) => b[1].sales - a[1].sales).slice(0, 10);
for (const [code, data] of topCustomers) {
  const pct = (data.sales / totalSales * 100).toFixed(1);
  console.log(`${code}: "${data.name}" sales=${Math.round(data.sales/1000)}, pct=${pct}%, count=${data.count}`);
}

// 5. Top Salespersons 
console.log('\n=== TOP SALESPERSONS ===');
const bySP = {};
for (const r of salesRows) {
  if (!r.salesperson) continue;
  if (!bySP[r.salesperson]) bySP[r.salesperson] = { sales: 0, count: 0 };
  bySP[r.salesperson].sales += r.amount;
  bySP[r.salesperson].count++;
}
for (const [sp, data] of Object.entries(bySP).sort((a, b) => b[1].sales - a[1].sales)) {
  console.log(`${sp}: sales=${Math.round(data.sales/1000)}, count=${data.count}`);
}

// 6. P&L Summary
console.log('\n=== P&L SUMMARY (000 Baht) ===');
console.log(`Revenue: ${Math.round(totalSales/1000)}`);
console.log(`COGS: ${Math.round(totalCost/1000)}`);
console.log(`Gross Profit: ${Math.round((totalSales - totalCost)/1000)}`);
console.log(`GP%: ${((totalSales - totalCost)/totalSales*100).toFixed(1)}%`);
console.log(`Total Discount: ${Math.round(totalDiscount/1000)}`);
console.log(`Unique customers: ${Object.keys(byCustomer).length}`);
console.log(`Total invoices: ${salesRows.length}`);
