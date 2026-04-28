// State
let allCategories = [];
let searchTimeout = null;

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadCategories();

    const input = document.getElementById('searchInput');
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') searchGuns();
    });
    input.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(searchGuns, 300);
    });
    input.focus();
});

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

async function fetchAPI(url) {
    const res = await fetch(url);
    return res.json();
}

// Load stats
async function loadStats() {
    try {
        const data = await fetchAPI('/api/guns');
        document.getElementById('statGuns').textContent = data.guns.length;
        const codes = await fetchAPI('/api/search?q=');
        document.getElementById('statCodes').textContent = codes.total || '...';
    } catch (e) {
        console.error('Failed to load stats:', e);
    }
}

// Load category tags
async function loadCategories() {
    try {
        const data = await fetchAPI('/api/categories');
        allCategories = data.categories || [];
        const container = document.getElementById('categoryTags');
        container.innerHTML = '';
        allCategories.forEach(cat => {
            const tag = document.createElement('button');
            tag.className = 'category-tag';
            tag.textContent = cat;
            tag.onclick = () => filterByCategory(cat, tag);
            container.appendChild(tag);
        });
    } catch (e) {
        console.error('Failed to load categories:', e);
    }
}

let activeCategory = '';

function filterByCategory(cat, tag) {
    const tags = document.querySelectorAll('.category-tag');
    if (activeCategory === cat) {
        activeCategory = '';
        tags.forEach(t => t.classList.remove('active'));
        document.getElementById('searchInput').value = '';
        searchGuns();
        return;
    }
    activeCategory = cat;
    tags.forEach(t => t.classList.remove('active'));
    tag.classList.add('active');
    document.getElementById('searchInput').value = cat;
    searchGuns();
}

// Main search
async function searchGuns() {
    const query = document.getElementById('searchInput').value.trim();
    const container = document.getElementById('resultsContainer');
    const header = document.getElementById('resultsHeader');
    const countLabel = document.getElementById('resultsCount');

    if (!query) {
        container.innerHTML = `
            <div class="no-results">
                <div class="big-icon">🔍</div>
                <p>输入枪械名称搜索改枪方案</p>
                <div class="suggestion-list">
                    <span class="suggestion-tag" onclick="quickSearch('M4')">M4A1</span>
                    <span class="suggestion-tag" onclick="quickSearch('AKM')">AKM</span>
                    <span class="suggestion-tag" onclick="quickSearch('PKM')">PKM</span>
                    <span class="suggestion-tag" onclick="quickSearch('M14')">M14</span>
                    <span class="suggestion-tag" onclick="quickSearch('MP7')">MP7</span>
                    <span class="suggestion-tag" onclick="quickSearch('AR57')">AR57</span>
                    <span class="suggestion-tag" onclick="quickSearch('腾龙')">腾龙</span>
                    <span class="suggestion-tag" onclick="quickSearch('K416')">K416</span>
                </div>
            </div>`;
        header.style.display = 'none';
        return;
    }

    try {
        const data = await fetchAPI(`/api/search?q=${encodeURIComponent(query)}`);
        const { results, total } = data;

        if (total === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <div class="big-icon">😕</div>
                    <p>未找到 "${query}" 的相关结果</p>
                    <p style="font-size:0.9em;margin-top:8px;color:#556677;">试试其他名称，如 M4、AKM、PKM</p>
                </div>`;
            header.style.display = 'none';
            return;
        }

        header.style.display = 'block';
        countLabel.textContent = `找到 ${total} 个改枪方案`;

        // Group by gun name
        const groups = {};
        results.forEach(entry => {
            const key = entry.gun || '未知';
            if (!groups[key]) groups[key] = [];
            groups[key].push(entry);
        });

        container.innerHTML = '';
        Object.entries(groups).forEach(([gun, entries]) => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'gun-group';

            // Header with first entry's note
            const firstEntry = entries[0];
            const modeCounts = {};
            entries.forEach(e => {
                modeCounts[e.mode] = (modeCounts[e.mode] || 0) + 1;
            });
            const modeSummary = Object.entries(modeCounts)
                .map(([m, c]) => `${m}(${c}套)`)
                .join(' ');

            groupDiv.innerHTML = `
                <div class="gun-group-header">
                    <h2>${gun}</h2>
                    <span class="gun-meta">${entries.length} 套方案 | ${modeSummary}</span>
                </div>
                ${firstEntry.note ? `<div class="gun-note">💡 ${firstEntry.note}</div>` : ''}
                <div class="code-list"></div>
            `;

            const codeList = groupDiv.querySelector('.code-list');
            entries.forEach(entry => {
                const modeClass = getModeClass(entry.mode);
                const card = document.createElement('div');
                card.className = 'code-card';
                card.innerHTML = `
                    <span class="mode-badge ${modeClass}">${entry.mode}</span>
                    <span class="code-text" onclick="copyCode('${entry.code}', this)">${entry.code}</span>
                    <span class="code-desc">${entry.description || ''}</span>
                    <button class="copy-btn" onclick="copyCode('${entry.code}', this)">复制</button>
                `;
                codeList.appendChild(card);
            });

            container.appendChild(groupDiv);
        });

    } catch (e) {
        console.error('Search failed:', e);
        container.innerHTML = `<div class="no-results"><p>查询失败，请检查服务是否运行</p></div>`;
        header.style.display = 'none';
    }
}

function getModeClass(mode) {
    if (!mode) return '';
    if (mode.includes('高手版')) return 'high-level';
    if (mode === '全面战场') return 'quan-mian';
    return 'feng-huo';
}

function quickSearch(name) {
    document.getElementById('searchInput').value = name;
    // Clear active category
    activeCategory = '';
    document.querySelectorAll('.category-tag').forEach(t => t.classList.remove('active'));
    searchGuns();
}

// Copy code with feedback
async function copyCode(code, el) {
    try {
        await navigator.clipboard.writeText(code);
        // Visual feedback
        const elements = document.querySelectorAll('.copy-btn, .code-text');
        let target = el;
        if (el.classList.contains('code-text')) {
            target = el.nextElementSibling; // find the copy-btn
        }
        if (target && target.classList.contains('copy-btn')) {
            const orig = target.textContent;
            target.textContent = '已复制';
            target.classList.add('copied');
            setTimeout(() => {
                target.textContent = orig;
                target.classList.remove('copied');
            }, 1500);
        } else {
            // fallback: show toast
            showToast('已复制: ' + code);
        }
    } catch (e) {
        // Fallback
        const textarea = document.createElement('textarea');
        textarea.value = code;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('已复制: ' + code);
    }
}
