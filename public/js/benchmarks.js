let currentBenchmarkData = [];
let currentType = 'general';
let currentFilter = 'general';
let metricKeys = [];
let latestAnalysisDoc = null;

// Filter mappings for each type
const filterMappings = {
    general: ['general'],
    health: ['general', 'image', 'multimodal', 'reasoning'],
    legal: ['general', 'multimodal', 'reasoning', 'retrieval'],
    finance: ['general', 'multimodal', 'reasoning', 'document_analysis'],
    education: ['general', 'document_image', 'multimodal', 'reasoning'],
    coding: ['general', 'codebase', 'multimodal', 'reasoning']
};

// Initialize the page
document.addEventListener('DOMContentLoaded', function () {
    setupEventListeners();
    // Ensure defaults are set to General on first load
    const typeSelect = document.getElementById('typeFilter');
    const filterSelect = document.getElementById('filterByFilter');
    if (typeSelect) typeSelect.value = 'general';
    updateFilterOptions('general');
    if (filterSelect) filterSelect.value = 'general';

    // Auto-load the default General → General benchmarks
    loadBenchmarksFromAPI();
});

function setupEventListeners() {
    const typeFilter = document.getElementById('typeFilter');
    const filterByFilter = document.getElementById('filterByFilter');
    const sortBy = document.getElementById('sortBy');
    const loadBtn = document.getElementById('loadBenchmarksBtn');
    const refreshBtn = document.getElementById('refreshBenchmarksBtn');
    const regenerateBtn = document.getElementById('regenerateAnalysisBtn');

    if (typeFilter) {
        typeFilter.addEventListener('change', function (e) {
            updateFilterOptions(e.target.value);
        });
    }

    if (loadBtn) {
        loadBtn.addEventListener('click', loadBenchmarksFromAPI);
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshBenchmarks);
    }

    if (regenerateBtn) {
        regenerateBtn.addEventListener('click', () => generateBenchmarkAnalysis(true));
    }

    if (sortBy) {
        sortBy.addEventListener('change', function () {
            if (currentBenchmarkData.length > 0) {
                displayBenchmarks();
            }
        });
    }
}

async function refreshBenchmarks() {
    const typeSelect = document.getElementById('typeFilter');
    const filterSelect = document.getElementById('filterByFilter');

    if (!typeSelect || !filterSelect) return;

    currentType = typeSelect.value;
    currentFilter = filterSelect.value;

    const btn = document.getElementById('refreshBenchmarksBtn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Refreshing...';
    }

    try {
        const res = await fetch('/api/benchmark-data/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: currentType, filter: currentFilter })
        });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(errorText || 'Failed to refresh benchmark data');
        }
    } catch (error) {
        console.error('[Benchmarks UI] Refresh error:', error);
        alert(`Refresh failed: ${error.message}`);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Refresh (Force Fetch)';
        }
    }

    await loadBenchmarksFromAPI();
}

function updateFilterOptions(type) {
    const filterBySelect = document.getElementById('filterByFilter');
    if (!filterBySelect) return;

    const filters = filterMappings[type] || ['general'];
    filterBySelect.innerHTML = '';

    filters.forEach(filter => {
        const option = document.createElement('option');
        option.value = filter;
        option.textContent = formatFilterName(filter);
        filterBySelect.appendChild(option);
    });
}

function formatFilterName(filter) {
    return filter
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

async function loadBenchmarksFromAPI() {
    const typeSelect = document.getElementById('typeFilter');
    const filterSelect = document.getElementById('filterByFilter');

    if (!typeSelect || !filterSelect) return;

    currentType = typeSelect.value;
    currentFilter = filterSelect.value;

    const tbody = document.getElementById('benchmarksTableBody');
    if (!tbody) return;

    // Show loading state
    tbody.innerHTML = `
        <tr>
            <td colspan="10" class="px-4 py-8 text-center text-text-secondary">
                <div class="flex items-center justify-center gap-2">
                    <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                    Loading benchmarks...
                </div>
            </td>
        </tr>
    `;

    try {
        // Fetch from our API endpoint
        console.log(`[Benchmarks UI] Loading benchmarks for type=${currentType}, filter=${currentFilter}`);
        const response = await fetch(`/api/benchmark-data?type=${currentType}&filter=${currentFilter}`);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error(`[Benchmarks UI] API Error: ${response.status} ${response.statusText}`, errorData);
            throw new Error(`Failed to fetch: ${response.status} ${response.statusText} - ${errorData.message || 'Unknown error'}`);
        }

        const data = await response.json();
        console.log(`[Benchmarks UI] Received data with ${data.models?.length || 0} models`);

        if (data.models && Array.isArray(data.models)) {
            currentBenchmarkData = data.models;

            // Build metric keys from the data
            metricKeys = buildMetricKeys(data);
            renderTableHeader(metricKeys);

            displayBenchmarks();
            revealAnalysisSection();
            await loadExistingAnalysis();
        } else {
            throw new Error('Invalid data format: missing models array');
        }
    } catch (error) {
        console.error('[Benchmarks UI] Error loading benchmarks:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="px-4 py-8 text-center text-text-secondary">
                    <h3 class="text-lg font-semibold mb-2 text-text-primary">Error loading benchmarks</h3>
                    <p class="text-sm">${error.message}</p>
                    <p class="text-xs text-text-secondary mt-2">Check browser console for details</p>
                </td>
            </tr>
        `;
    }
}

function buildMetricKeys(benchmarkData) {
    const keys = new Set();

    if (benchmarkData.models && Array.isArray(benchmarkData.models)) {
        benchmarkData.models.forEach(model => {
            if (model.scores) {
                Object.keys(model.scores).forEach(key => {
                    if (model.scores[key] !== null && model.scores[key] !== undefined) {
                        keys.add(key);
                    }
                });
            }
        });
    }

    const allKeys = Array.from(keys);
    // Sort keys alphabetically for consistency
    return allKeys.sort((a, b) => a.localeCompare(b));
}

function renderTableHeader(keys) {
    const thead = document.getElementById('benchmarksTableHead');
    if (!thead) return;

    const tr = thead.querySelector('tr');
    if (!tr) return;

    // Remove existing metric headers (keep Model and Organization)
    while (tr.children.length > 2) {
        tr.removeChild(tr.lastChild);
    }

    keys.forEach(key => {
        const th = document.createElement('th');
        th.className = 'px-4 py-3 text-left font-semibold text-xs whitespace-nowrap benchmark-header-cell border-b-2 border-border-color';
        th.style.position = 'sticky';
        th.style.top = '0';
        th.style.zIndex = '20';
        th.innerHTML = escapeHtml(key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));
        tr.appendChild(th);
    });
}

function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function revealAnalysisSection() {
    const section = document.getElementById('benchmarkAiAnalysisSection');
    const regenerateBtn = document.getElementById('regenerateAnalysisBtn');

    if (section) {
        section.style.display = 'block';
    }

    if (regenerateBtn) {
        regenerateBtn.disabled = false;
    }
}

async function loadExistingAnalysis() {
    const content = document.getElementById('benchmarkAiAnalysisContent');

    if (!content) return;

    try {
        const response = await fetch(`/api/benchmark-data/analysis?type=${currentType}&filter=${currentFilter}`);
        if (response.status === 404) {
            latestAnalysisDoc = null;
            await generateBenchmarkAnalysis(false, true);
            return;
        }

        if (!response.ok) {
            throw new Error(`Failed to fetch analysis: ${response.status}`);
        }

        const doc = await response.json();
        latestAnalysisDoc = doc;
        renderAnalysisContent(doc);
    } catch (error) {
        console.error('[Benchmarks UI] Error loading analysis:', error);
        content.innerHTML = `<div class="text-red-500 text-sm">${escapeHtml(error.message)}</div>`;
    }
}

async function generateBenchmarkAnalysis(force = false, isAuto = false) {
    const content = document.getElementById('benchmarkAiAnalysisContent');

    if (!currentBenchmarkData || currentBenchmarkData.length === 0) {
        if (!isAuto) {
            alert('Load benchmark data first so we can send the table to the analysis service.');
        }
        return;
    }

    const endpoint = force ? '/api/benchmark-data/analysis/regenerate' : '/api/benchmark-data/analysis';
    content.innerHTML = '<div class="text-text-secondary text-sm">Generating analysis...</div>';

    try {
        const payload = {
            type: currentType,
            filter: currentFilter,
            json_data: JSON.stringify({ type: currentType, filter_by: currentFilter, models: currentBenchmarkData })
        };

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || `Analysis request failed with status ${response.status}`);
        }

        const result = await response.json();
        const doc = result.data || result;
        latestAnalysisDoc = doc;
        renderAnalysisContent(doc);
        if (!isAuto && force) {
            // no-op placeholder for potential toast
        }
    } catch (error) {
        console.error('[Benchmarks UI] Error generating analysis:', error);
        content.innerHTML = `<div class="text-red-500 text-sm">${escapeHtml(error.message)}</div>`;
    }
}

function renderAnalysisContent(doc) {
    const content = document.getElementById('benchmarkAiAnalysisContent');
    if (!content) return;

    const analysis = doc?.analysis;
    const analysisText = typeof analysis === 'string'
        ? analysis
        : (analysis && typeof analysis === 'object' && typeof analysis.analysis === 'string'
            ? analysis.analysis
            : '');

    const rendered = renderMarkdown(analysisText);

    content.innerHTML = `
        <div class="text-base leading-relaxed space-y-3">${rendered}</div>
    `;
}

// Minimal markdown renderer for headings, bold/italic, lists, and line breaks
function renderMarkdown(md = '') {
    const lines = escapeHtml(md).split(/\n/);
    const parts = [];
    let inList = false;

    const flushList = () => {
        if (inList) {
            parts.push('</ul>');
            inList = false;
        }
    };

    lines.forEach(rawLine => {
        const line = rawLine.trimEnd();

        if (line.trim() === '') {
            flushList();
            return;
        }

        // Headings
        if (line.startsWith('### ')) {
            flushList();
            parts.push(`<h3>${line.slice(4)}</h3>`);
            return;
        }
        if (line.startsWith('## ')) {
            flushList();
            parts.push(`<h2>${line.slice(3)}</h2>`);
            return;
        }
        if (line.startsWith('# ')) {
            flushList();
            parts.push(`<h1>${line.slice(2)}</h1>`);
            return;
        }

        // Lists
        if (line.startsWith('- ') || line.startsWith('* ')) {
            if (!inList) {
                parts.push('<ul>');
                inList = true;
            }
            parts.push(`<li>${line.slice(2)}</li>`);
            return;
        }

        // Inline bold/italic
        let text = line.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
        parts.push(`<p>${text}</p>`);
    });

    flushList();

    return parts.join('\n');
}

function displayBenchmarks() {
    const tbody = document.getElementById('benchmarksTableBody');
    if (!tbody) return;

    if (!currentBenchmarkData || currentBenchmarkData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="${metricKeys.length + 2}" class="px-4 py-8 text-center text-text-secondary">
                    No benchmark data available. Click "Load Benchmarks" to fetch data.
                </td>
            </tr>
        `;
        return;
    }

    // Apply sorting
    const sortBy = document.getElementById('sortBy')?.value || 'rank';
    const sorted = sortBenchmarks([...currentBenchmarkData], sortBy);

    // Build table rows
    tbody.innerHTML = sorted.map(model => {
        const modelName = model.model_name || 'Unknown';
        const org = model.organization || 'N/A';

        let rowHTML = `
            <tr class="border-b border-border-color hover:bg-primary/5 transition-colors cursor-pointer group" 
                onclick="navigateToModel('${escapeHtml(modelName)}')">
                <td class="px-4 py-3 text-white font-semibold benchmark-model-cell border-r-2 border-border-color" style="position: sticky; left: 0; z-index: 10; box-shadow: 2px 0 4px rgba(0,0,0,0.1);">${escapeHtml(modelName)}</td>
                <td class="px-4 py-3 text-text-secondary text-sm">${escapeHtml(org)}</td>
        `;

        // Add metric values
        metricKeys.forEach(key => {
            const value = model.scores?.[key];
            const displayValue = value !== null && value !== undefined ?
                (typeof value === 'number' ? value.toFixed(2) : value) :
                '-';
            rowHTML += `<td class="px-4 py-3 text-text-secondary text-sm whitespace-nowrap">${escapeHtml(displayValue)}</td>`;
        });

        rowHTML += '</tr>';
        return rowHTML;
    }).join('');
}

function sortBenchmarks(models, sortBy) {
    if (sortBy === 'rank') {
        return models.sort((a, b) => (a.rank || 0) - (b.rank || 0));
    } else if (sortBy === 'name') {
        return models.sort((a, b) =>
            (a.model_name || '').localeCompare(b.model_name || '')
        );
    }
    return models;
}

function navigateToModel(modelName) {
    window.location.href = `/model/${encodeURIComponent(modelName)}`;
}
