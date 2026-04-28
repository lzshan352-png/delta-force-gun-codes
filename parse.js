const fs = require('fs');

const raw = fs.readFileSync('新建 文本文档.txt', 'utf8');
const lines = raw.split('\n').map(l => l.trim()).filter(l => l);

const result = [];
let currentCategory = '';
let currentGun = '';
let currentNote = '';
let currentMode = '烽火地带';
let inHighLevelSection = false;

// All gun names (shorter names first to avoid partial matching issues)
const ALL_GUNS = [
  // Rifles
  'AR57', 'MCX LT', 'MK47', 'KC17', 'K437', 'M7', 'G3', 'SCAR-H', 'SCAR',
  'SG552', 'PTR-32', 'M16A4', 'M16', 'K416', 'M4A1', 'M4', 'QBZ95-1', 'QBZ',
  'ASh-12', 'ASH-12', 'AK-12', 'AKM', 'AUG', 'AS Val', 'ASVAL', '腾龙',
  'CAR-15', 'AKS-74U', 'AKS',
  // SMGs
  'MK4', '勇士', 'SR-3M', 'SMG-45', 'P90', 'MP7', 'MP5', 'QCQ171', 'Vector', 'UZI', '野牛',
  // Snipers
  'M82', 'AWM', 'M700', 'R93', 'SV-98', 'SV98',
  // Shotguns
  'FS-12', '725', 'S12K', 'M1014', 'M870',
  // LMGs
  'PKM', 'M250', 'M249', 'QJB201', 'QJB',
  // Marksman
  'M14', '杠杆式步枪', '杠杆', 'SVD', 'SR-25', 'SR25', 'PSG-1', 'Mini-14', 'VSS', 'SKS',
  // Pistols
  'M1911', 'G17', '93R', 'G18', '沙漠之鹰', '.357左轮', 'QSZ92G',
  // Bow
  '复合弓'
];

// Remove duplicates while preserving order
const seen = new Set();
const GUNS = ALL_GUNS.filter(g => { const key = g.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true; });

function findGunInText(text) {
  // Try longest match first
  const sorted = [...GUNS].sort((a, b) => b.length - a.length);
  for (const gun of sorted) {
    if (text.includes(gun)) return gun;
  }
  return null;
}

const CATEGORY_MAP = {
  '步枪：': '步枪', '步枪:': '步枪',
  '冲锋枪：': '冲锋枪', '冲锋枪:': '冲锋枪',
  '狙击枪：': '狙击枪', '狙击枪:': '狙击枪',
  '霰弹枪：': '霰弹枪', '霰弹枪:': '霰弹枪',
  '轻机枪：': '轻机枪', '轻机枪:': '轻机枪',
  '射手步枪：': '射手步枪', '射手步枪:': '射手步枪',
  '手枪：': '手枪', '手枪:': '手枪',
  '复合弓：': '复合弓', '复合弓:': '复合弓',
};

// Category override map for guns that might be misidentified
const GUN_CATEGORY = {
  'AR57': '步枪', 'MCX LT': '步枪', 'MK47': '步枪', 'KC17': '步枪',
  'K437': '步枪', 'M7': '步枪', 'G3': '步枪', 'SCAR-H': '步枪', 'SCAR': '步枪',
  'SG552': '步枪', 'PTR-32': '步枪', 'M16A4': '步枪', 'M16': '步枪',
  'K416': '步枪', 'M4A1': '步枪', 'M4': '步枪', 'QBZ95-1': '步枪', 'QBZ': '步枪',
  'ASh-12': '步枪', 'ASH-12': '步枪', 'AK-12': '步枪', 'AKM': '步枪',
  'AUG': '步枪', 'AS Val': '步枪', 'ASVAL': '步枪', '腾龙': '步枪',
  'CAR-15': '步枪', 'AKS-74U': '步枪', 'AKS': '步枪',
  'MK4': '冲锋枪', '勇士': '冲锋枪', 'SR-3M': '冲锋枪', 'SMG-45': '冲锋枪',
  'P90': '冲锋枪', 'MP7': '冲锋枪', 'MP5': '冲锋枪', 'QCQ171': '冲锋枪',
  'Vector': '冲锋枪', 'UZI': '冲锋枪', '野牛': '冲锋枪',
  'M82': '狙击枪', 'AWM': '狙击枪', 'M700': '狙击枪', 'R93': '狙击枪',
  'SV-98': '狙击枪', 'SV98': '狙击枪',
  'FS-12': '霰弹枪', '725': '霰弹枪', 'S12K': '霰弹枪', 'M1014': '霰弹枪', 'M870': '霰弹枪',
  'PKM': '轻机枪', 'M250': '轻机枪', 'M249': '轻机枪', 'QJB201': '轻机枪', 'QJB': '轻机枪',
  'M14': '射手步枪', '杠杆式步枪': '射手步枪', '杠杆': '射手步枪', 'SVD': '射手步枪',
  'SR-25': '射手步枪', 'SR25': '射手步枪', 'PSG-1': '射手步枪', 'Mini-14': '射手步枪',
  'VSS': '射手步枪', 'SKS': '射手步枪',
  'M1911': '手枪', 'G17': '手枪', '93R': '手枪', 'G18': '手枪',
  '沙漠之鹰': '手枪', '.357左轮': '手枪', 'QSZ92G': '手枪',
  '复合弓': '复合弓'
};

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const trimmedLine = line.replace(/^\d+\t/, '').trim();
  if (!trimmedLine) continue;

  // Skip title/header lines
  if (/^(S9推荐|绿色字体|枪械代码排序|注[：:]|高手版改装|烽火地带[：:]|全面战场[：:])/.test(trimmedLine)) {
    if (trimmedLine.includes('高手版改装')) {
      inHighLevelSection = true;
      currentMode = '烽火地带-高手版';
    }
    continue;
  }

  // Detect category lines
  let catMatch = false;
  for (const [key, cat] of Object.entries(CATEGORY_MAP)) {
    if (trimmedLine === cat || trimmedLine === key.replace(/[：:]/g, '')) {
      currentCategory = cat;
      catMatch = true;
      break;
    }
  }
  if (catMatch) continue;

  // Detect mode
  if (trimmedLine === '烽火地带' || trimmedLine.startsWith('烽火地带')) {
    if (!trimmedLine.includes('复制') && !trimmedLine.includes('手机')) {
      currentMode = '烽火地带';
      inHighLevelSection = false;
      continue;
    }
  }
  if (trimmedLine === '全面战场' || trimmedLine.startsWith('全面战场')) {
    if (!trimmedLine.includes('复制') && !trimmedLine.includes('手机')) {
      currentMode = '全面战场';
      continue;
    }
  }

  // Detect gun header lines:
  // "GUNNAME：（note）" or "GUNNAME:（note）" → has note
  // "MCX LT突击步枪：" or "MK47:" → just header, no note → reset note
  let gunNoteMatch = false;

  // First try: exact gun name followed by colon, possibly with note
  for (const gun of GUNS) {
    // Pattern: "GUNNAME:" or "GUNNAME：" at start (maybe followed by more text)
    const pattern = new RegExp(`^${gun.replace(/[.+?^${}()|[\]\\]/g, '\\$&')}[：:](.*)`);
    const m = trimmedLine.match(pattern);
    if (m) {
      const afterColon = m[1].trim();
      currentGun = gun;
      if (afterColon && afterColon.length > 0) {
        // Has content after colon → treat as note
        currentNote = afterColon.replace(/[（）()]/g, '').trim();
      } else {
        // Just "GUNNAME:" with nothing after → reset note
        currentNote = '';
      }
      gunNoteMatch = true;
      break;
    }
  }

  // Second try: lines like "MCX LT突击步枪：" or "MCX LT突击步枪:"
  // where gun name is embedded in longer text followed by colon
  if (!gunNoteMatch) {
    for (const gun of GUNS) {
      const pattern = new RegExp(`^${gun.replace(/[.+?^${}()|[\]\\]/g, '\\$&')}.{0,20}[：:]\\s*$`);
      if (pattern.test(trimmedLine)) {
        currentGun = gun;
        currentNote = ''; // Just a header, no note
        gunNoteMatch = true;
        break;
      }
    }
  }
  if (gunNoteMatch) continue;

  // Detect code lines
  // Pattern: "枪全名-模式-CODE   (说明)" or "枪全名-模式-CODE"
  const codePatterns = [
    // Format with description in parentheses: CODE（说明） or CODE (说明)
    /(.+?)-([^-]+?)-(\s*[A-Z0-9]{15,})\s*[（(]\s*(.+?)\s*[）)]\s*$/,
    // Format with description without parens but with space separator: CODE  说明
    /(.+?)-([^-]+?)-(\s*[A-Z0-9]{15,})\s{2,}(.+?)$/,
    // Code only, no description
    /(.+?)-([^-]+?)-(\s*[A-Z0-9]{15,})\s*$/
  ];

  let matched = false;
  for (const pattern of codePatterns) {
    const m = trimmedLine.match(pattern);
    if (m) {
      let fullName = m[1].trim();
      let mode = m[2].trim();
      let code = m[3].trim();
      let description = m[4] ? m[4].replace(/[（）()]/g, '').trim() : '';

      // Override mode for 全面战场 entries
      if (mode.includes('全面战场')) currentMode = '全面战场';

      // Determine gun name from the full name
      let gunName = '';
      if (currentGun && fullName.includes(currentGun)) {
        gunName = currentGun;
      } else {
        gunName = findGunInText(fullName) || findGunInText(line) || currentGun || '';
      }

      // If the entry explicitly names a different gun, update currentGun and reset note
      if (gunName && gunName !== currentGun) {
        currentGun = gunName;
        currentNote = ''; // Reset note for new gun unless it had an explicit note header earlier
      }

      result.push({
        id: result.length + 1,
        gun: gunName || currentGun || fullName.split('-')[0],
        fullName: fullName,
        category: GUN_CATEGORY[gunName] || currentCategory || '',
        mode: currentMode,
        code: code,
        description: description,
        note: currentNote || ''
      });
      matched = true;
      break;
    }
  }

  if (!matched) {
    // Check if it's a bare code line (just code + description)
    const bareCode = trimmedLine.match(/^([A-Z0-9]{15,})\s*[（(]?\s*(.+?)\s*[）)]?\s*$/);
    if (bareCode && currentGun) {
      result.push({
        id: result.length + 1,
        gun: currentGun,
        fullName: '',
        category: GUN_CATEGORY[currentGun] || currentCategory || '',
        mode: currentMode,
        code: bareCode[1].trim(),
        description: bareCode[2].replace(/[（）()]/g, '').trim(),
        note: currentNote || ''
      });
      matched = true;
    }
  }
}

// Gun name normalization
const GUN_NORMALIZE = {
  'M4': 'M4A1',
  'M16': 'M16A4',
  'QBZ': 'QBZ95-1',
  'SCAR': 'SCAR-H',
  'AKS': 'AKS-74U',
  '杠杆': '杠杆式步枪',
  'SV98': 'SV-98',
  'QJB': 'QJB201',
  'SR25': 'SR-25',
  'ASVAL': 'AS Val'
};

// Normalize gun names
result.forEach(r => {
  const normalized = GUN_NORMALIZE[r.gun];
  if (normalized) r.gun = normalized;
});

fs.writeFileSync('guns.json', JSON.stringify(result, null, 2), 'utf8');
console.log(`Parsed ${result.length} entries`);
console.log(`Categories found: ${[...new Set(result.map(r => r.category))].join(', ')}`);
console.log(`Unique guns: ${[...new Set(result.map(r => r.gun))].sort().join(', ')}`);

// Check for entries with empty descriptions
const emptyDesc = result.filter(r => !r.description);
console.log(`\nEntries without description: ${emptyDesc.length}`);
