const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'guns.json');

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Load data
function loadData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load data:', e.message);
    return [];
  }
}

// Gun name normalization map (aliases)
const GUN_ALIASES = {
  'aks': 'AKS-74U',
  'aks74u': 'AKS-74U',
  'asval': 'AS Val',
  'as val': 'AS Val',
  '杠杆': '杠杆式步枪',
  'scar': 'SCAR-H',
  'scarh': 'SCAR-H',
  'm4': 'M4A1',
  'm4a1': 'M4A1',
  'm16': 'M16A4',
  'm16a4': 'M16A4',
  'qbz': 'QBZ95-1',
  'qbz95': 'QBZ95-1',
  'qbz951': 'QBZ95-1',
  'sv98': 'SV-98',
  'qjb': 'QJB201',
  'qjb201': 'QJB201',
  'sr25': 'SR-25',
  'sr25': 'SR-25',
  'ash12': 'ASh-12',
  'ash-12': 'ASh-12',
  'sr3m': 'SR-3M',
  'sr-3m': 'SR-3M',
  'mini14': 'Mini-14',
  'mini 14': 'Mini-14',
  'psg1': 'PSG-1',
  'psg-1': 'PSG-1',
};

function normalizeGunName(name) {
  const key = name.toLowerCase().replace(/[\s\-_]/g, '');
  return GUN_ALIASES[key] || name;
}

// Search API
app.get('/api/search', (req, res) => {
  const query = (req.query.q || '').trim().toLowerCase();
  if (!query) {
    return res.json({ results: [], total: 0, query: '' });
  }

  const data = loadData();

  // Normalize query to match gun names
  const normalizedQuery = normalizeGunName(query.toLowerCase());

  const results = data.filter(entry => {
    const gunMatch = entry.gun && entry.gun.toLowerCase().includes(query);
    const gunMatchNormalized = entry.gun && entry.gun.toLowerCase().includes(normalizedQuery.toLowerCase());
    const fullNameMatch = entry.fullName && entry.fullName.toLowerCase().includes(query);
    const categoryMatch = entry.category && entry.category.toLowerCase().includes(query);
    const descMatch = entry.description && entry.description.toLowerCase().includes(query);
    return gunMatch || gunMatchNormalized || fullNameMatch || categoryMatch || descMatch;
  });

  res.json({ results, total: results.length, query });
});

// Get all guns (unique names)
app.get('/api/guns', (req, res) => {
  const data = loadData();
  const guns = [...new Set(data.map(d => d.gun))].sort();
  res.json({ guns });
});

// Get categories
app.get('/api/categories', (req, res) => {
  const data = loadData();
  const categories = [...new Set(data.map(d => d.category))].filter(Boolean);
  res.json({ categories });
});

// Update data (for future real-time updates)
app.post('/api/update', (req, res) => {
  const { entries } = req.body;
  if (!entries || !Array.isArray(entries)) {
    return res.status(400).json({ error: 'Invalid data format' });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(entries, null, 2), 'utf8');
  res.json({ success: true, count: entries.length });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`三角洲行动 改枪码查询系统启动！`);
  console.log(`访问地址: http://localhost:${PORT}`);
});
