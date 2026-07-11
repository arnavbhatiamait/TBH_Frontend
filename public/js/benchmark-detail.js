let allBenchmarks = [];
let allModels = [];

// Fetch provider benchmarks and models from MongoDB database
async function fetchProviderData() {
    if (isModel) {
        await fetchModelData();
        return;
    }
    try {
        // Always fetch from MongoDB database
        const [benchmarksRes, modelsRes] = await Promise.all([
            fetch(`/api/benchmarks/provider/${encodeURIComponent(provider)}`),
            fetch('/api/models')
        ]);

        if (!benchmarksRes.ok || !modelsRes.ok) {
            throw new Error('Failed to fetch data from database');
        }

        allBenchmarks = await benchmarksRes.json();
        allModels = await modelsRes.json();

        // Ensure we have valid data from database
        if (!Array.isArray(allBenchmarks)) {
            allBenchmarks = [];
        }
        if (!Array.isArray(allModels)) {
            allModels = [];
        }

        // Filter models by provider
        const providerModels = allModels.filter(model => model.provider === provider);

        displayProviderOverview(providerModels);
        displayBenchmarks(allBenchmarks);

    } catch (error) {
        console.error('Error fetching provider data from database:', error);
        document.getElementById('providerOverview').innerHTML = `
            <div class="text-center text-text-secondary py-12">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error loading provider data</h3>
                <p>Unable to fetch data from MongoDB database.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
        document.getElementById('benchmarksContainer').innerHTML = `
            <div class="text-center text-text-secondary py-12">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error loading benchmarks</h3>
                <p>Unable to fetch data from MongoDB database.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
    }
}

// Fetch model data directly
async function fetchModelData() {
    try {
        const resp = await fetch(`/api/models/${encodeURIComponent(provider)}/details`);
        if (!resp.ok) {
            // Fallback to BenchmarkData when legacy collection misses the model
            const fallback = await fetchModelFromBenchmarkData(provider);
            if (!fallback) throw new Error(`HTTP ${resp.status}`);
            displayModelOverview(fallback);
            displayAllScores(flattenBenchmarkScores(fallback));
            return;
        }

        const data = await resp.json();

        console.log('Model data received:', data);

        // Display model overview
        displayModelOverview(data);

        // Update header
        const header = document.querySelector('section h2');
        if (header) header.textContent = `Benchmark Scores — ${provider}`;

        // Display all scores
        const allMetrics = flattenBenchmarkScores(data);

        console.log('Extracted metrics:', allMetrics);
        displayAllScores(allMetrics);

    } catch (error) {
        console.error('Error fetching model data:', error);
        document.getElementById('providerOverview').innerHTML = `
            <div class="text-center text-text-secondary py-12">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error loading model data</h3>
                <p>Unable to fetch data from MongoDB database.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
        document.getElementById('benchmarksContainer').innerHTML = `
            <div class="text-center text-text-secondary py-12">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error loading scores</h3>
                <p>Unable to fetch data from MongoDB database.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
    }
}

// Get all scores for a provided model from MongoDB and display on ALL Benchmarks section
async function getAllScoresForModel(modelName) {
    try {
        const resp = await fetch(`/api/models/${encodeURIComponent(modelName)}/details`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();

        // Extract all metrics from all benchmarks for the model
        const allMetrics = [];
        if (data && Array.isArray(data.allBenchmarks)) {
            data.allBenchmarks.forEach(benchmark => {
                const metrics = extractNumericMetrics(benchmark);
                metrics.forEach(m => {
                    allMetrics.push({ key: m.key, value: m.value, benchmark: benchmark.testDataset || benchmark.modelName });
                });
            });
        }

        // Display all scores in the ALL Benchmarks section
        displayAllScores(allMetrics);

    } catch (error) {
        console.error('Error fetching all scores for model:', error);
        document.getElementById('benchmarksContainer').innerHTML = `
            <div class="text-center text-text-secondary py-12">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error loading all scores</h3>
                <p>Unable to fetch data from MongoDB database.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
    }
}

// Display model overview
function displayModelOverview(data) {
    const container = document.getElementById('providerOverview');

    const model = data.model || data.allBenchmarks[0];
    if (!model) return;

    const icon = getProviderIcon(model.provider || model.organization);
    const description = getProviderDescription(model.provider || model.organization);

    // Build model details section
    const modelDetailsHtml = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            ${model.organization ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">Organization</div>
                <div class="text-lg font-semibold text-text-primary">${model.organization}</div>
            </div>
            ` : ''}
            ${model.parameters ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">Parameters</div>
                <div class="text-lg font-semibold text-text-primary">${model.parameters}</div>
            </div>
            ` : ''}
            ${model.model_size ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">Model Size</div>
                <div class="text-lg font-semibold text-text-primary">${model.model_size}</div>
            </div>
            ` : ''}
            ${model.licenses ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">License</div>
                <div class="text-lg font-semibold text-text-primary">${model.licenses}</div>
            </div>
            ` : ''}
            ${model.latency_ms ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">Latency</div>
                <div class="text-lg font-semibold text-text-primary">${model.latency_ms} ms</div>
            </div>
            ` : ''}
            ${model.cost_per_1k_tokens ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">Cost per 1K Tokens</div>
                <div class="text-lg font-semibold text-text-primary">$${model.cost_per_1k_tokens}</div>
            </div>
            ` : ''}
            ${model.inference_device ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-1">Inference Device</div>
                <div class="text-lg font-semibold text-text-primary">${model.inference_device}</div>
            </div>
            ` : ''}
            ${model.domains && Array.isArray(model.domains) && model.domains.length > 0 ? `
            <div class="bg-card-bg border border-border-color rounded-lg p-4 md:col-span-2 lg:col-span-3">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Domains</div>
                <div class="flex flex-wrap gap-2">
                    ${model.domains.map(domain => `<span class="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">${domain}</span>`).join('')}
                </div>
            </div>
            ` : ''}
        </div>
    `;

    container.innerHTML = `
        <div class="flex items-center gap-6 mb-8 pb-8 border-b border-border-color">
            <div class="text-5xl w-20 h-20 flex items-center justify-center bg-primary/10 rounded-2xl">${icon}</div>
            <div>
                <h2 class="text-3xl font-bold text-text-primary mb-2">${model.modelName || model.model_name}</h2>
                <p class="text-text-secondary">Version ${model.modelVersion || 'N/A'} • ${model.provider || model.organization || 'N/A'}</p>
                ${description ? `<p class="text-text-secondary">${description}</p>` : ''}
            </div>
        </div>

        ${modelDetailsHtml}

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Benchmarks</div>
                <div class="text-4xl font-black text-primary">${data.allBenchmarks ? data.allBenchmarks.length : (data.benchmarkDataEntries ? data.benchmarkDataEntries.length : 0)}</div>
            </div>
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Provider</div>
                <div class="text-2xl font-bold text-primary">${model.provider || model.organization || 'N/A'}</div>
            </div>
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Last Updated</div>
                <div class="text-lg font-bold text-primary">${model.benchmarkDate ? new Date(model.benchmarkDate).toLocaleDateString() : 'N/A'}</div>
            </div>
        </div>

        ${model.notes ? `
        <div class="bg-card-bg border border-border-color rounded-lg p-4 mb-6">
            <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Notes</div>
            <div class="text-sm text-text-primary">${model.notes}</div>
        </div>
        ` : ''}
    `;
}

// Display provider overview
function displayProviderOverview(models) {
    const container = document.getElementById('providerOverview');

    // Calculate stats
    const modelCount = models.length;
    const benchmarkCount = allBenchmarks.length;

    // Calculate averages
    const avgAccuracy = calculateAverage(allBenchmarks, 'parameters.accuracy');
    const avgReasoning = calculateAverage(allBenchmarks, 'parameters.reasoning');
    const avgSpeed = calculateAverage(allBenchmarks, 'parameters.speed');

    const icon = getProviderIcon(provider);
    const description = getProviderDescription(provider);

    container.innerHTML = `
        <div class="flex items-center gap-6 mb-8 pb-8 border-b border-border-color">
            <div class="text-5xl w-20 h-20 flex items-center justify-center bg-primary/10 rounded-2xl">${icon}</div>
            <div>
                <h2 class="text-3xl font-bold text-text-primary mb-2">${provider}</h2>
                <div class="text-text-secondary">${description}</div>
            </div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Models</div>
                <div class="text-4xl font-black text-primary">${modelCount}</div>
            </div>
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Benchmarks</div>
                <div class="text-4xl font-black text-primary">${benchmarkCount}</div>
            </div>
            ${avgAccuracy ? `
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Avg Overall</div>
                <div class="text-4xl font-black text-primary">${avgAccuracy}</div>
            </div>
            ` : ''}
            ${avgReasoning ? `
            <div class="text-center">
                <div class="text-xs text-text-secondary uppercase tracking-wider mb-2">Avg Reasoning</div>
                <div class="text-4xl font-black text-primary">${avgReasoning}</div>
            </div>
            ` : ''}
        </div>

        ${models.length > 0 ? `
        <div class="mt-8 pt-8 border-t border-border-color">
            <h3 class="text-sm text-text-secondary uppercase tracking-wider mb-4">Available Models</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="modelsGrid">
                ${models.map(model => `
                    <div class="model-card cursor-pointer bg-primary/5 p-4 rounded-lg border border-primary/10" data-model-name="${encodeURIComponent(model.name)}">
                        <h4 class="font-semibold text-text-primary mb-1">${model.name}</h4>
                        <p class="text-sm text-text-secondary">Version ${model.version}</p>
                    </div>
                `).join('')}
            </div>
        </div>
        ` : ''}
    `;

    // attach click handlers to model cards after rendering (removed setTimeout for faster performance)
    if (models.length > 0) {
        const cards = document.querySelectorAll('.model-card');
        cards.forEach(card => {
            card.addEventListener('click', async () => {
                // highlight selection
                cards.forEach(c => c.classList.remove('ring-4', 'ring-primary/30'));
                card.classList.add('ring-4', 'ring-primary/30');

                const modelName = decodeURIComponent(card.getAttribute('data-model-name'));
                try {
                    const resp = await fetch(`/api/models/${encodeURIComponent(modelName)}/details`);
                    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
                    const data = await resp.json();

                    // Update header
                    const header = document.querySelector('section h2');
                    if (header) header.textContent = `Benchmark Scores — ${modelName}`;

                    // Display all scores
                    const allMetrics = [];
                    if (data && Array.isArray(data.allBenchmarks)) {
                        data.allBenchmarks.forEach(benchmark => {
                            const metrics = extractNumericMetrics(benchmark);
                            metrics.forEach(m => {
                                allMetrics.push({ key: m.key, value: m.value, benchmark: benchmark.testDataset || benchmark.modelName });
                            });
                        });
                    }
                    displayAllScores(allMetrics);
                } catch (err) {
                    console.error('Failed to load model benchmarks:', err);
                }
            });
        });
    }
}

// Display benchmarks
function displayBenchmarks(benchmarks) {
    const container = document.getElementById('benchmarksContainer');

    if (!benchmarks || benchmarks.length === 0) {
        container.innerHTML = `
            <div class="text-center text-text-secondary py-12">
                <h3 class="text-xl font-semibold text-text-primary mb-2">No benchmarks found</h3>
                <p>No benchmark data available in MongoDB database for this provider.</p>
                <p class="text-sm mt-2">Upload data using: <code class="bg-card-bg px-2 py-1 rounded">npm run upload-csv</code></p>
            </div>
        `;
        return;
    }

    // Display data from MongoDB - render ALL numeric metrics found for each benchmark
    container.innerHTML = benchmarks.map(benchmark => {
        const metricEntries = extractNumericMetrics(benchmark);

        const metricsHtml = metricEntries.length > 0 ? metricEntries.map(metric => `
            <div class="bg-primary/5 rounded-lg p-4 text-center">
                <div class="text-xs text-text-secondary mb-2">${formatMetricLabel(metric.key)}</div>
                <div class="text-2xl font-bold text-primary">
                    ${formatMetricValue(metric.value)}
                </div>
            </div>
        `).join('') : `
            <div class="text-text-secondary">No numeric scores available</div>
        `;

        return `
            <div class="bg-card-bg border border-border-color rounded-xl p-6 mb-6">
                <div class="flex justify-between items-start mb-6">
                    <div>
                        <h2 class="text-2xl font-bold text-text-primary mb-2">
                            ${benchmark.modelName} 
                            <span class="text-sm text-text-secondary font-normal">${benchmark.modelVersion || ''}</span>
                        </h2>
                        <div class="flex items-center gap-2 text-text-secondary">
                            <span>📊</span>
                            <span>${benchmark.testDataset || ''}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-xs text-text-secondary mb-1">Tested on</div>
                        <div class="text-sm text-text-primary">
                            ${benchmark.benchmarkDate ? new Date(benchmark.benchmarkDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''}
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                    ${metricsHtml}
                </div>
            </div>
        `;
    }).join('');
}


// Extract numeric metric entries from a benchmark document (from parameters and additionalMetrics)
function extractNumericMetrics(benchmark) {
    const entries = [];
    const params = benchmark.parameters || {};

    for (const key of Object.keys(params)) {
        const val = params[key];
        if (Array.isArray(val)) {
            val.forEach(v => { if (typeof v === 'number' && !isNaN(v)) entries.push({ key, value: v }); });
        } else if (typeof val === 'number' && !isNaN(val)) {
            entries.push({ key, value: val });
        }
    }

    const additional = benchmark.additionalMetrics || benchmark.additionalMetricsMap || {};
    if (additional && typeof additional === 'object') {
        for (const key of Object.keys(additional)) {
            const val = additional[key];
            if (Array.isArray(val)) {
                val.forEach(v => { if (typeof v === 'number' && !isNaN(v)) entries.push({ key, value: v }); });
            } else if (typeof val === 'number' && !isNaN(val)) {
                entries.push({ key, value: val });
            }
        }
    }

    return entries;
}

// Format metric key (camelCase -> Title Case with spaces)
function formatMetricLabel(key) {
    if (!key) return '';
    const spaced = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-]+/g, ' ');
    return spaced.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// Display all scores for a model
function displayAllScores(allMetrics) {
    const container = document.getElementById('benchmarksContainer');

    if (allMetrics.length === 0) {
        container.innerHTML = '<div class="text-center text-text-secondary py-12">No scores available for this model.</div>';
        return;
    }

    const metricsHtml = allMetrics.map(metric => `
        <div class="bg-primary/5 rounded-lg p-4 text-center">
            <div class="text-xs text-text-secondary mb-2">${formatMetricLabel(metric.key)}</div>
            <div class="text-2xl font-bold text-primary">
                ${formatMetricValue(metric.value)}
            </div>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="bg-card-bg border border-border-color rounded-xl p-6">
            <h3 class="text-xl font-bold text-text-primary mb-6">Benchmark Scores</h3>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                ${metricsHtml}
            </div>
        </div>
    `;
}

// Flatten benchmark scores from either BenchmarkData entries or legacy benchmarks
function flattenBenchmarkScores(data) {
    const allMetrics = [];

    if (data && Array.isArray(data.benchmarkDataEntries)) {
        data.benchmarkDataEntries.forEach(entry => {
            if (entry.scores) {
                Object.entries(entry.scores).forEach(([key, value]) => {
                    const numeric = parseFloat(value);
                    if (!isNaN(numeric)) {
                        allMetrics.push({
                            key,
                            value: numeric,
                            benchmark: `${entry.benchmark_name || entry.type || 'Benchmark'} (${entry.filter || entry.filter_by || ''})`
                        });
                    }
                });
            }
        });
    }

    if (allMetrics.length === 0 && data && Array.isArray(data.allBenchmarks)) {
        data.allBenchmarks.forEach(benchmark => {
            const metrics = extractNumericMetrics(benchmark);
            metrics.forEach(m => {
                allMetrics.push({ key: m.key, value: m.value, benchmark: benchmark.testDataset || benchmark.modelName });
            });
        });
    }

    return allMetrics;
}

// Sort benchmarks
function sortBenchmarks(benchmarks, sortBy) {
    const sorted = [...benchmarks];

    switch (sortBy) {
        case 'date':
            sorted.sort((a, b) => new Date(b.benchmarkDate) - new Date(a.benchmarkDate));
            break;
        case 'accuracy':
            sorted.sort((a, b) => {
                const aScore = a.parameters.humanitysLastExam || a.parameters.accuracy || 0;
                const bScore = b.parameters.humanitysLastExam || b.parameters.accuracy || 0;
                return bScore - aScore;
            });
            break;
        case 'reasoning':
            sorted.sort((a, b) => {
                const aScore = a.parameters.gpqaDiamond || a.parameters.reasoning || 0;
                const bScore = b.parameters.gpqaDiamond || b.parameters.reasoning || 0;
                return bScore - aScore;
            });
            break;
        case 'name':
            sorted.sort((a, b) => a.modelName.localeCompare(b.modelName));
            break;
    }

    return sorted;
}

// Get score class for color coding
function getScoreClass(score) {
    // Uniform brand color: keep single hue in light/dark via text-primary
    return 'text-primary';
}

// Fallback: fetch a model from BenchmarkData (e.g., general/general) when legacy collection is missing
async function fetchModelFromBenchmarkData(modelName) {
    const candidates = [
        ['general', 'general'],
        ['health', 'general'],
        ['legal', 'general'],
        ['finance', 'general'],
        ['education', 'general'],
        ['coding', 'general']
    ];

    for (const [type, filter] of candidates) {
        const res = await fetch(`/api/benchmark-data?type=${encodeURIComponent(type)}&filter=${encodeURIComponent(filter)}`);
        if (!res.ok) continue;
        const data = await res.json();
        const target = (data.models || []).find(m => (m.model_name || '').toLowerCase() === modelName.toLowerCase());
        if (!target) continue;

        const normalizedModel = {
            modelName: target.model_name,
            model_name: target.model_name,
            provider: target.organization,
            organization: target.organization,
            parameters: target.scores || {},
            benchmarkDate: data.fetched_at,
            testDataset: data.benchmark_name,
            notes: target.notes || ''
        };

        return {
            model: normalizedModel,
            benchmarkDataEntries: [
                {
                    benchmark_name: data.benchmark_name,
                    type: data.type,
                    filter: data.filter_by,
                    scores: target.scores || {},
                    metrics: data.metrics || []
                }
            ]
        };
    }

    return null;
}

// Calculate average of a field from benchmarks
function calculateAverage(benchmarks, fieldPath) {
    const values = benchmarks
        .map(b => {
            const keys = fieldPath.split('.');
            let value = b;
            for (const key of keys) {
                value = value?.[key];
            }
            return value;
        })
        .filter(v => v !== null && v !== undefined && !isNaN(v));

    if (values.length === 0) return null;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
}

// Format large numbers
function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// Format metric value
function formatMetricValue(value) {
    return value;
}

// Get provider icon
function getProviderIcon(provider) {
    const icons = {
        'OpenAI': '🤖',
        'Google': '🔍',
        'Anthropic': '🧠',
        'xAI': '🚀',
        'Meta': '📘',
        'Mistral AI': '🌪️',
        'Moonshot AI': '🌙',
        'Unknown': '🤔'
    };
    return icons[provider] || icons['Unknown'];
}

// Get provider description
function getProviderDescription(provider) {
    const descriptions = {
        'OpenAI': 'Leading AI research company known for GPT models',
        'Google': 'Tech giant with advanced AI capabilities',
        'Anthropic': 'AI safety-focused company building helpful AI',
        'xAI': 'AI company founded by Elon Musk',
        'Meta': 'Social media giant expanding into AI',
        'Mistral AI': 'European AI company focused on open models',
        'Moonshot AI': 'Chinese AI company pushing boundaries',
        'Unknown': 'Independent AI research and development'
    };
    return descriptions[provider] || descriptions['Unknown'];
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.startsWith('/model/')) {
        fetchModelData();
    } else {
        fetchProviderData();

        document.getElementById('sortBy').addEventListener('change', (e) => {
            const sortedBenchmarks = sortBenchmarks(allBenchmarks, e.target.value);
            displayBenchmarks(sortedBenchmarks);
        });
    }

    // Load previously saved analysis on page load
    async function loadSavedAnalysis() {
        try {
            const response = await fetch(`/api/ai-analysis/${encodeURIComponent(provider)}`);
            if (response.ok) {
                const data = await response.json();
                const reportElem = document.getElementById('ai-report');
                const loadingElem = document.getElementById('ai-loading');
                const analyzeBtn = document.getElementById('analyze-btn');

                if (reportElem && data.response) {
                    loadingElem.classList.add('hidden');
                    reportElem.classList.remove('hidden');

                    // Hide the analyze button when analysis already exists
                    if (analyzeBtn) {
                        analyzeBtn.style.display = 'none';
                    }

                    if (window.marked) {
                        window.marked.setOptions({
                            breaks: true,
                            gfm: true,
                        });
                        reportElem.innerHTML = window.marked.parse(data.response);
                    } else {
                        reportElem.textContent = data.response;
                    }
                }
            }
        } catch (error) {
            console.log('No saved analysis found or error loading:', error);
        }
    }

    // Load saved analysis when page loads
    loadSavedAnalysis();

    const analyzeBtn = document.getElementById('analyze-btn');
    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', async () => {
            const reportElem = document.getElementById('ai-report');
            const loadingElem = document.getElementById('ai-loading');

            // Collect all visible benchmark scores
            const scoreBlocks = document.querySelectorAll('#benchmarksContainer .grid > div');
            let scoreList = [];
            scoreBlocks.forEach(block => {
                const label = block.querySelector('.text-xs')?.textContent?.trim();
                const value = block.querySelector('.text-2xl, .text-lg, .text-4xl')?.textContent?.trim();
                if (label && value && !isNaN(Number(value))) {
                    scoreList.push(`${label} ${value}`);
                }
            });
            const scoreString = scoreList.join(', ');

            // Collect all model names visible on the page (if any)
            let modelNames = [];
            // Try to get model names from model cards (if present)
            const modelCards = document.querySelectorAll('.model-card[data-model-name]');
            modelCards.forEach(card => {
                const name = decodeURIComponent(card.getAttribute('data-model-name'));
                if (name) modelNames.push(name);
            });
            // If no model cards, try to get from header (for single model view)
            if (modelNames.length === 0) {
                const header = document.querySelector('section h2');
                if (header) {
                    // Try to extract model name from header text
                    const match = header.textContent.match(/Benchmark Scores — (.+)/);
                    if (match && match[1]) {
                        modelNames.push(match[1].trim());
                    }
                }
            }
            // Concatenate model names with scoreString
            let combinedString = scoreString;
            if (modelNames.length > 0) {
                combinedString = modelNames.join(', ') + ': ' + scoreString;
            }

            // Show loading state
            reportElem.classList.add('hidden');
            loadingElem.classList.remove('hidden');

            try {
                // Always use backend proxy to avoid CORS
                const response = await axios.post('/api/ai-analysis',
                    { list_of_scores: combinedString }
                );

                // Hide loading state
                loadingElem.classList.add('hidden');
                reportElem.classList.remove('hidden');

                // Render markdown using marked.js with improved formatting
                if (window.marked) {
                    // Configure marked for better rendering
                    window.marked.setOptions({
                        breaks: true,
                        gfm: true,
                    });
                    reportElem.innerHTML = window.marked.parse(response.data.response);
                } else {
                    reportElem.textContent = response.data.response;
                }

                // Save analysis to database
                await axios.post('/api/ai-analysis/save', {
                    modelNames,
                    scores: scoreString,
                    response: response.data.response,
                    provider
                }).catch(err => console.error('Failed to save analysis:', err));

                // Smooth scroll to report
                setTimeout(() => {
                    reportElem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }, 100);
            } catch (error) {
                loadingElem.classList.add('hidden');
                reportElem.classList.remove('hidden');
                reportElem.innerHTML = '<div class="bg-red-500/20 border border-red-500 text-red-200 p-4 rounded-lg">Error: ' + (error.response?.data?.error || error.message) + '</div>';
            }
        });
    }
});
