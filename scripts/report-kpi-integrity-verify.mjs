import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/components/views/ReportsView.tsx', 'utf8');

// GABAH V2 has no Helpdesk/ticket/SLA reporting. KPIs must come from supported
// asset, loan and maintenance records and must not depend on retired ticket data.
assert.doesNotMatch(source, /\\b(?:ticket|sla|resolvedTickets)\\b/i,
  'V2 report must not reintroduce ticket queues or ticket SLA KPIs');
assert.doesNotMatch(source, /96\.8%?|18 Menit|100% Jadwal Akurat|96\.5%|98\.2%|2\.1 Jam|5\.4 Jam|14\.2 Jam/,
  'report KPIs must not use hardcoded operational values');
assert.match(source, /safeAssets = Array\.isArray\(assets\) \? assets : \[\]/);
assert.match(source, /safeLoans = Array\.isArray\(loans\) \? loans : \[\]/);
assert.match(source, /safeMaintenances = Array\.isArray\(maintenanceSchedules\) \? maintenanceSchedules : \[\]/);
assert.match(source, /locationOnlyOwnerValues = new Set\(\['SC', 'SUPPLY CHAIN', 'RPC', 'PIBC'\]\)/);
assert.match(source, /Owner belum diklasifikasikan \/ berisi kode lokasi/);
assert.doesNotMatch(source, /Devisi SC \(Supply Chain|Devisi PIBC \(Pasar Induk/);
assert.match(source, /bukan pembukuan atau perhitungan PSAK 16/);
assert.match(source, /bukan standar akuntansi atau daftar kategori resmi/);
assert.match(source, /filteredMaintenances\.length === 0 \? '—'/);
assert.match(source, /const normalizeOwnerCode = \(value: unknown\) => String\(value \|\| ''\)\.trim\(\)\.toUpperCase\(\)/);
assert.match(source, /normalizeOwnerCode\(l\.owner_division\)/);
assert.doesNotMatch(source, /l\.owner_division \|\| l\.asset_number\?\.split\('-'\)\[0\]/,
  'loan ownership must never be inferred from asset-number prefixes');
assert.match(source, /normalizeOwnerCode\(m\.owner_division \|\| 'Umum'\)/);
assert.match(source, /totalMaintenanceBudget = filteredMaintenances\.reduce/);
assert.match(source, /totalAssetValue = filteredAssets\.reduce/);
assert.match(source, /totalNetBookValue = depreciations\.reduce/);
console.log('Report KPI data integrity: checks passed');


const licenseView = fs.readFileSync('src/components/views/LicensesView.tsx', 'utf8');
assert.match(licenseView, /const renewalMetrics = licenseAssets\.flatMap/);
assert.match(licenseView, /const overdueRenewals = renewalMetrics\.filter/);
assert.match(licenseView, /const upcomingRenewals = renewalMetrics\.filter/);
assert.match(licenseView, /nearestUpcomingRenewal\.license\.name/);
assert.match(licenseView, /Terlambat \{Math\.abs\(daysRemaining\)\} Hari/);
assert.doesNotMatch(licenseView, /1 Kontrak \(54 Hari\)|Sophos Intercept X Advanced/,
  'license renewal KPI must not display a hardcoded product or expiry countdown');
