import { readFileSync, existsSync } from 'fs'
import path from 'path'

function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') { inQuotes = !inQuotes }
    else if (line[i] === ',' && !inQuotes) { result.push(current.trim()); current = '' }
    else { current += line[i] }
  }
  result.push(current.trim())
  return result
}

function analyzeCSV(raw, label, yearPrefix) {
  const lines = raw.split('\n').filter(l => l.trim())
  const header = parseCSVLine(lines[0])

  let dimIdx = -1, noIdx = -1, amtIdx = -1
  header.forEach((h, i) => {
    if (h.includes('Shortcut Dimension 1 Code')) dimIdx = i
    if (h === 'No_') noIdx = i
    if (h === 'Amount') amtIdx = i
  })

  console.log(`\n=== ${label} (year prefix: ${yearPrefix}) ===`)
  console.log(`Total rows: ${lines.length - 1}`)
  console.log(`Dim1 col idx: ${dimIdx}, No_ col idx: ${noIdx}, Amount col idx: ${amtIdx}`)

  const codeRevenue = {}
  const codeCount = {}
  let ivDnCount = 0

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i])
    const no = (cols[noIdx] || '').trim()
    const amount = parseFloat((cols[amtIdx] || '0').replace(/,/g, '')) || 0
    const dimCode = (cols[dimIdx] || '(empty)').trim() || '(empty)'

    const ivPfx = `IV${yearPrefix}`
    const dnPfx = `DN${yearPrefix}`
    if (!no.startsWith(ivPfx) && !no.startsWith(dnPfx)) continue
    if (amount <= 0) continue

    ivDnCount++
    if (!codeRevenue[dimCode]) codeRevenue[dimCode] = 0
    if (!codeCount[dimCode]) codeCount[dimCode] = 0
    codeRevenue[dimCode] += amount
    codeCount[dimCode]++
  }

  console.log(`IV/DN rows with amount > 0: ${ivDnCount}`)
  console.log(`\nShortcut Dimension 1 Code breakdown:`)

  const sorted = Object.entries(codeRevenue).sort((a, b) => b[1] - a[1])
  const total = sorted.reduce((s, [, v]) => s + v, 0)
  for (const [code, rev] of sorted) {
    const pct = ((rev / total) * 100).toFixed(1)
    console.log(`  ${code.padEnd(15)} | Count: ${String(codeCount[code]).padStart(5)} | Revenue: ${(rev / 1000).toFixed(0).padStart(10)} ('000 THB) | ${pct}%`)
  }
  console.log(`  ${'TOTAL'.padEnd(15)} | Count: ${String(ivDnCount).padStart(5)} | Revenue: ${(total / 1000).toFixed(0).padStart(10)} ('000 THB) | 100%`)
}

// Try multiple possible paths
const cwd = process.cwd()
console.log("CWD:", cwd)

const tryPaths = (filename) => {
  const candidates = [
    path.join(cwd, filename),
    path.join(cwd, 'scripts', filename),
    path.join(cwd, 'public', 'data', filename),
    path.join('/home/user', filename),
    path.join('/home/user/scripts', filename),
    path.join('/home/user/public/data', filename),
    path.join('/app', filename),
    path.join('/app/scripts', filename),
    path.join('/app/public/data', filename),
  ]
  for (const p of candidates) {
    if (existsSync(p)) {
      console.log(`Found: ${p}`)
      return readFileSync(p, 'utf-8')
    }
  }
  console.log(`NOT FOUND: ${filename}, tried: ${candidates.join(', ')}`)
  return null
}

const raw2025 = tryPaths('sales-2025.csv')
const raw2024 = tryPaths('Sales-Revenue-2024.csv')

if (raw2025) analyzeCSV(raw2025, 'Sales 2025', '25')
else console.log('SKIP 2025 - file not found')

if (raw2024) analyzeCSV(raw2024, 'Sales 2024', '24')
else console.log('SKIP 2024 - file not found')
