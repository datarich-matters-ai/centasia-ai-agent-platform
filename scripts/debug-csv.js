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

// Check header row - find the exact index of Shortcut Dimension 2 Code
const headerLine = lines[2];
const headers = parseCSVLine(headerLine);
const dim2Index = headers.findIndex(h => h.includes('Dimension 2'));
const spIndex = headers.findIndex(h => h.includes('Salesperson'));
console.log('Dimension 2 Code at index:', dim2Index);
console.log('Salesperson Code at index:', spIndex);

// Check a few data rows at those indices
for (let i = 3; i < 8; i++) {
  const cols = parseCSVLine(lines[i]);
  console.log(`\nRow ${i}: No_=${cols[5]}, Dim2=[${cols[dim2Index]}], SP=[${cols[spIndex]}], TotalCols=${cols.length}`);
  // Also print what's around index 33
  console.log(`  cols[32]=[${cols[32]}] cols[33]=[${cols[33]}] cols[34]=[${cols[34]}]`);
}

// Find first row that contains MS-PPA in raw text
const ppLine = lines.findIndex(l => l.includes('MS-PPA'));
if (ppLine >= 0) {
  const cols = parseCSVLine(lines[ppLine]);
  console.log(`\nFirst MS-PPA row (line ${ppLine}): No_=${cols[5]}, Dim2idx=${dim2Index}:[${cols[dim2Index]}]`);
  console.log(`  cols[32]=[${cols[32]}] cols[33]=[${cols[33]}] cols[34]=[${cols[34]}]`);
}
