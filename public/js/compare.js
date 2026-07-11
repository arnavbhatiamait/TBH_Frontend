let allModels = [];
let allBenchmarks = [];
const allowedModels = [
    'Mistral Large',
    'Llama 3',
    'Gemini Pro',
    'Gpt-4',
    'Claude 3 opus'
];

// Fetch all models and benchmarks from MongoDB database
async function fetchModels() {
    try {
        // Always fetch from MongoDB database
        const [modelsRes, benchmarksRes] = await Promise.all([
            fetch('/api/models'),
            fetch('/api/benchmarks')
        ]);

        if (!modelsRes.ok || !benchmarksRes.ok) {
            throw new Error('Failed to fetch data from database');
        }

        allModels = await modelsRes.json();
        allBenchmarks = await benchmarksRes.json();

        // Ensure we have valid data from database
        if (!Array.isArray(allModels)) {
            allModels = [];
        }
        if (!Array.isArray(allBenchmarks)) {
            allBenchmarks = [];
        }

        populateModelDropdowns();

    } catch (error) {
        console.error('Error fetching models from database:', error);
        const model1Select = document.getElementById('model1');
        const model2Select = document.getElementById('model2');
        if (model1Select) {
            model1Select.innerHTML = '<option value="">Error loading models</option>';
        }
        if (model2Select) {
            model2Select.innerHTML = '<option value="">Error loading models</option>';
        }
    }
}

// Populate model dropdowns with unique model names from database
function populateModelDropdowns() {
    const model1Select = document.getElementById('model1');
    const model2Select = document.getElementById('model2');
    if (!model1Select || !model2Select) return;

    const normalize = name => (name || '').toLowerCase();
    const uniqueModelNames = [...new Set(allBenchmarks.map(b => b.modelName))];

    // Reset and add placeholder
    model1Select.innerHTML = '<option value="">Select a model...</option>';
    model2Select.innerHTML = '<option value="">Select a model...</option>';

    // Only include the allowed models in the given order
    allowedModels.forEach(allowed => {
        const match = uniqueModelNames.find(name => normalize(name) === normalize(allowed));
        if (!match) return;

        const option1 = document.createElement('option');
        option1.value = match;
        option1.textContent = match;
        model1Select.appendChild(option1);

        const option2 = document.createElement('option');
        option2.value = match;
        option2.textContent = match;
        model2Select.appendChild(option2);
    });
}

// Compare two models
async function compareModels() {
    const model1Name = document.getElementById('model1').value;
    const model2Name = document.getElementById('model2').value;

    if (!model1Name || !model2Name) {
        alert('Please select both models to compare');
        return;
    }

    if (model1Name === model2Name) {
        alert('Please select two different models');
        return;
    }

    try {
        // Fetch benchmark data for both models from MongoDB
        const [model1Benchmarks, model2Benchmarks] = await Promise.all([
            fetch(`/api/benchmarks/${encodeURIComponent(model1Name)}`),
            fetch(`/api/benchmarks/${encodeURIComponent(model2Name)}`)
        ]);

        if (!model1Benchmarks.ok || !model2Benchmarks.ok) {
            throw new Error('Failed to fetch model data from database');
        }

        const model1Data = await model1Benchmarks.json();
        const model2Data = await model2Benchmarks.json();

        if (!Array.isArray(model1Data) || model1Data.length === 0) {
            throw new Error(`No benchmark data found for ${model1Name}`);
        }
        if (!Array.isArray(model2Data) || model2Data.length === 0) {
            throw new Error(`No benchmark data found for ${model2Name}`);
        }

        // Get the latest benchmark entry for each model
        const model1 = model1Data[0];
        const model2 = model2Data[0];

        displayComparison(model1, model2);

    } catch (error) {
        console.error('Error comparing models:', error);
        const container = document.getElementById('comparisonContainer');
        container.innerHTML = `
            <div class="p-8 text-center text-text-secondary">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error comparing models</h3>
                <p>Unable to fetch data from MongoDB database.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
    }
}

// Display comparison table
function displayComparison(model1, model2) {
    const container = document.getElementById('comparisonContainer');
    const comparisonSection = document.getElementById('comparisonSection');

    comparisonSection.style.display = 'block';

    const params1 = model1.parameters || {};
    const params2 = model2.parameters || {};

    // Define all possible benchmark fields from the database schema
    const benchmarkFields = [
        { key: 'reasoning', name: 'Reasoning', label: 'Reasoning Ability' },
        { key: 'gpqaDiamond', name: 'GPQA Diamond', label: 'Advanced Reasoning' },
        { key: 'aime2025', name: 'AIME 2025', label: 'Math Benchmark' },
        { key: 'sweBench', name: 'SWE Bench', label: 'Software Engineering' },
        { key: 'humanitysLastExam', name: "Humanity's Last Exam", label: 'Overall Knowledge' },
        { key: 'accuracy', name: 'Accuracy', label: 'Overall Accuracy' },
        { key: 'speed', name: 'Speed', label: 'Processing Speed' },
        { key: 'tokenThroughput', name: 'Token Throughput', label: 'Throughput Performance' },
        { key: 'latency', name: 'Latency', label: 'Response Time' },
        { key: 'cost', name: 'Cost', label: 'Cost per Request' },
        { key: 'contextWindow', name: 'Context Window', label: 'Context Size' }
    ];

    // Get all additional metrics from both models
    const allKeys = new Set([
        ...Object.keys(params1),
        ...Object.keys(params2)
    ]);

    // Build benchmarks array - only include if BOTH models have the score
    const benchmarks = [];

    // Check predefined fields
    benchmarkFields.forEach(field => {
        const model1Score = params1[field.key];
        const model2Score = params2[field.key];

        // Only include if BOTH models have a score
        if (model1Score !== null && model1Score !== undefined &&
            model2Score !== null && model2Score !== undefined) {
            benchmarks.push({
                name: field.name,
                label: field.label,
                key: field.key,
                model1Score: model1Score,
                model2Score: model2Score
            });
        }
    });

    // Check for any additional metrics not in predefined list
    allKeys.forEach(key => {
        // Skip if already processed or if it's not a parameter field
        if (benchmarkFields.some(f => f.key === key)) return;

        const model1Score = params1[key];
        const model2Score = params2[key];

        // Only include if BOTH models have a score
        if (model1Score !== null && model1Score !== undefined &&
            model2Score !== null && model2Score !== undefined) {
            // Format key name for display (convert camelCase to Title Case)
            const displayName = key
                .replace(/([A-Z])/g, ' $1')
                .replace(/^./, str => str.toUpperCase())
                .trim();

            benchmarks.push({
                name: displayName,
                label: displayName,
                key: key,
                model1Score: model1Score,
                model2Score: model2Score
            });
        }
    });

    const benchmarksWithScores = benchmarks;

    if (benchmarksWithScores.length === 0) {
        container.innerHTML = `
            <div class="p-8 text-center text-text-secondary">
                <p class="text-lg mb-2">No common benchmark scores available for comparison.</p>
                <p>Both models must have scores in the same benchmark category to compare.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="overflow-x-auto">
            <table class="w-full border-collapse">
                <thead class="bg-primary/10 border-b border-border-color">
                    <tr>
                        <th class="px-6 py-4 text-left font-semibold text-text-primary">Benchmark</th>
                        <th class="px-6 py-4 text-center font-semibold text-text-primary">
                            <div class="flex flex-col items-center">
                                <span>${model1.modelName}</span>
                                <span class="text-xs text-text-secondary font-normal">${model1.provider}</span>
                            </div>
                        </th>
                        <th class="px-6 py-4 text-center font-semibold text-text-primary">
                            <div class="flex flex-col items-center">
                                <span>${model2.modelName}</span>
                                <span class="text-xs text-text-secondary font-normal">${model2.provider}</span>
                            </div>
                        </th>
                        <th class="px-6 py-4 text-center font-semibold text-text-primary">Winner</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border-color">
                    ${benchmarksWithScores.map(benchmark => {
        const model1Score = benchmark.model1Score;
        const model2Score = benchmark.model2Score;

        let winner = null;
        let winnerClass = '';

        // Both scores exist (guaranteed by our filtering logic)
        // Determine winner based on whether lower or higher is better
        const isLowerBetter = benchmark.key === 'cost' || benchmark.key === 'latency' ||
            benchmark.name.toLowerCase().includes('cost') ||
            benchmark.name.toLowerCase().includes('latency') ||
            benchmark.name.toLowerCase().includes('price');

        if (isLowerBetter) {
            if (model1Score < model2Score) {
                winner = model1.modelName;
                winnerClass = 'text-success';
            } else if (model2Score < model1Score) {
                winner = model2.modelName;
                winnerClass = 'text-success';
            } else {
                winner = 'Tie';
                winnerClass = 'text-warning';
            }
        } else {
            if (model1Score > model2Score) {
                winner = model1.modelName;
                winnerClass = 'text-success';
            } else if (model2Score > model1Score) {
                winner = model2.modelName;
                winnerClass = 'text-success';
            } else {
                winner = 'Tie';
                winnerClass = 'text-warning';
            }
        }

        return `
                            <tr class="hover:bg-primary/5 transition-colors">
                                <td class="px-6 py-4">
                                    <div class="font-semibold text-text-primary">${benchmark.name}</div>
                                    <div class="text-xs text-text-secondary">${benchmark.label}</div>
                                </td>
                                <td class="px-6 py-4 text-center">
                                    <span class="text-2xl font-bold ${getScoreClass(model1Score, benchmark.name)}">${formatScore(model1Score, benchmark.name)}</span>
                                </td>
                                <td class="px-6 py-4 text-center">
                                    <span class="text-2xl font-bold ${getScoreClass(model2Score, benchmark.name)}">${formatScore(model2Score, benchmark.name)}</span>
                                </td>
                                <td class="px-6 py-4 text-center">
                                    <span class="font-semibold ${winnerClass}">${winner}</span>
                                </td>
                            </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
        
        <div class="p-6 bg-primary/5 border-t border-border-color">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="text-center">
                    <div class="text-sm text-text-secondary mb-1">Model 1 Provider</div>
                    <div class="font-semibold text-text-primary">${model1.provider}</div>
                </div>
                <div class="text-center">
                    <div class="text-sm text-text-secondary mb-1">Model 2 Provider</div>
                    <div class="font-semibold text-text-primary">${model2.provider}</div>
                </div>
            </div>
        </div>
    `;

    // Scroll to comparison section
    comparisonSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Format score based on benchmark type
function formatScore(score, benchmarkName) {
    const lowerName = benchmarkName.toLowerCase();

    // For context window and throughput, show as whole numbers with commas
    if (lowerName.includes('context') || lowerName.includes('window') ||
        lowerName.includes('throughput') || lowerName.includes('tokens/s')) {
        return Math.round(score).toLocaleString();
    }

    // For cost and pricing, show with more precision
    if (lowerName.includes('cost') || lowerName.includes('price') || lowerName.includes('pricing')) {
        if (score < 1) {
            return score.toFixed(4);
        }
        return score.toFixed(2);
    }

    // For latency and time measurements, show with precision
    if (lowerName.includes('latency') || lowerName.includes('time') ||
        lowerName.includes('chunk') || lowerName.includes('(s)')) {
        return score.toFixed(3);
    }

    // For speed, show as whole number
    if (lowerName.includes('speed')) {
        return Math.round(score).toLocaleString();
    }

    // For ELO scores, show as whole number
    if (lowerName.includes('elo')) {
        return Math.round(score).toLocaleString();
    }

    // For percentages and scores (typically 0-100), show one decimal
    if (score <= 100) {
        return score.toFixed(1);
    }

    // For large numbers, use commas
    if (score > 1000) {
        return Math.round(score).toLocaleString();
    }

    // Default: one decimal place
    return score.toFixed(1);
}

// Get score class for color coding
function getScoreClass(score, benchmarkName) {
    const lowerName = benchmarkName.toLowerCase();

    // For cost, latency, and time measurements, lower is better
    if (lowerName.includes('cost') || lowerName.includes('latency') ||
        lowerName.includes('time') || lowerName.includes('price') ||
        lowerName.includes('pricing')) {
        if (score <= 1) return 'text-success';
        if (score <= 5) return 'text-warning';
        return 'text-red-500';
    }

    // For percentages (0-100 range)
    if (score <= 100) {
        if (score >= 80) return 'text-success';
        if (score >= 60) return 'text-warning';
        return 'text-red-500';
    }

    // For ELO and large scores, higher is better
    if (lowerName.includes('elo') || score > 100) {
        if (score >= 1200) return 'text-success';
        if (score >= 1000) return 'text-warning';
        return 'text-red-500';
    }

    // Default: higher is better
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-warning';
    return 'text-red-500';
}

// AI Analysis function
async function runAIAnalysis() {
    const model1Name = document.getElementById('model1').value;
    const model2Name = document.getElementById('model2').value;

    if (!model1Name || !model2Name) {
        alert('Please select both models to compare');
        return;
    }

    if (model1Name === model2Name) {
        alert('Please select two different models');
        return;
    }

    const aiAnalysisBtn = document.getElementById('aiAnalysisBtn');
    const originalText = aiAnalysisBtn.textContent;
    aiAnalysisBtn.textContent = '🤖 Analyzing...';
    aiAnalysisBtn.disabled = true;

    try {
        // Fetch benchmark data for both models from MongoDB
        const [model1BenchmarksRes, model2BenchmarksRes] = await Promise.all([
            fetch(`/api/benchmarks/${encodeURIComponent(model1Name)}`),
            fetch(`/api/benchmarks/${encodeURIComponent(model2Name)}`)
        ]);

        if (!model1BenchmarksRes.ok || !model2BenchmarksRes.ok) {
            throw new Error('Failed to fetch model data from database');
        }

        const model1Benchmarks = await model1BenchmarksRes.json();
        const model2Benchmarks = await model2BenchmarksRes.json();

        if (!Array.isArray(model1Benchmarks) || model1Benchmarks.length === 0) {
            throw new Error(`No benchmark data found for ${model1Name}`);
        }
        if (!Array.isArray(model2Benchmarks) || model2Benchmarks.length === 0) {
            throw new Error(`No benchmark data found for ${model2Name}`);
        }

        // Get the latest benchmark entry for each model
        const model1Data = model1Benchmarks[0];
        const model2Data = model2Benchmarks[0];

        // Format model data with all scores
        const formatModelData = (modelData) => {
            const params = modelData.parameters || {};
            const scores = [];

            if (params.accuracy !== null && params.accuracy !== undefined) scores.push(`Accuracy: ${params.accuracy}`);
            if (params.speed !== null && params.speed !== undefined) scores.push(`Speed: ${params.speed}`);
            if (params.tokenThroughput !== null && params.tokenThroughput !== undefined) scores.push(`Token Throughput: ${params.tokenThroughput}`);
            if (params.latency !== null && params.latency !== undefined) scores.push(`Latency: ${params.latency}`);
            if (params.cost !== null && params.cost !== undefined) scores.push(`Cost: ${params.cost}`);
            if (params.reasoning !== null && params.reasoning !== undefined) scores.push(`Reasoning: ${params.reasoning}`);
            if (params.contextWindow !== null && params.contextWindow !== undefined) scores.push(`Context Window: ${params.contextWindow}`);
            if (params.gpqaDiamond !== null && params.gpqaDiamond !== undefined) scores.push(`GPQA Diamond: ${params.gpqaDiamond}`);
            if (params.aime2025 !== null && params.aime2025 !== undefined) scores.push(`AIME 2025: ${params.aime2025}`);
            if (params.sweBench !== null && params.sweBench !== undefined) scores.push(`SWE Bench: ${params.sweBench}`);
            if (params.humanitysLastExam !== null && params.humanitysLastExam !== undefined) scores.push(`Humanity's Last Exam: ${params.humanitysLastExam}`);

            return `${modelData.modelName} (${modelData.provider}) - ${scores.join(', ')}`;
        };

        const model1Str = formatModelData(model1Data);
        const model2Str = formatModelData(model2Data);

        // Call AI Analysis API
        const formData = new URLSearchParams();
        formData.append('model1', model1Str);
        formData.append('model2', model2Str);

        const response = await fetch('http://localhost:8000/compare_models/', {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: formData.toString()
        });

        if (!response.ok) {
            throw new Error(`AI Analysis API returned ${response.status}`);
        }

        const result = await response.json();
        displayAIAnalysis(result, model1Data, model2Data);

    } catch (error) {
        console.error('Error running AI analysis:', error);
        const container = document.getElementById('aiAnalysisContainer');
        const section = document.getElementById('aiAnalysisSection');
        section.style.display = 'block';
        container.innerHTML = `
            <div class="bg-card-bg border border-border-color rounded-xl p-8 text-center text-text-secondary">
                <h3 class="text-xl font-semibold text-text-primary mb-2">Error running AI analysis</h3>
                <p>Unable to complete the analysis.</p>
                <p class="text-sm mt-2 text-red-500">Error: ${error.message}</p>
            </div>
        `;
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } finally {
        aiAnalysisBtn.textContent = originalText;
        aiAnalysisBtn.disabled = false;
    }
}

// Display AI Analysis results
function displayAIAnalysis(result, model1Data, model2Data) {
    const container = document.getElementById('aiAnalysisContainer');
    const section = document.getElementById('aiAnalysisSection');

    section.style.display = 'block';

    const comparison = result.comparison_result;

    container.innerHTML = `
        <!-- Model 1 Analysis -->
        <div class="bg-card-bg border border-border-color rounded-xl p-6">
            <h3 class="text-2xl font-bold text-primary mb-4">
                ${model1Data.modelName} 
                <span class="text-sm text-text-secondary font-normal">(${model1Data.provider})</span>
            </h3>
            <div class="space-y-4">
                <div>
                    <h4 class="text-lg font-semibold text-success mb-2">💪 Strengths</h4>
                    <p class="text-text-secondary leading-relaxed">${comparison.model1.strengths}</p>
                </div>
                <div>
                    <h4 class="text-lg font-semibold text-warning mb-2">⚠️ Weaknesses</h4>
                    <p class="text-text-secondary leading-relaxed">${comparison.model1.weaknesses}</p>
                </div>
            </div>
        </div>

        <!-- Model 2 Analysis -->
        <div class="bg-card-bg border border-border-color rounded-xl p-6">
            <h3 class="text-2xl font-bold text-secondary mb-4">
                ${model2Data.modelName}
                <span class="text-sm text-text-secondary font-normal">(${model2Data.provider})</span>
            </h3>
            <div class="space-y-4">
                <div>
                    <h4 class="text-lg font-semibold text-success mb-2">💪 Strengths</h4>
                    <p class="text-text-secondary leading-relaxed">${comparison.model2.strengths}</p>
                </div>
                <div>
                    <h4 class="text-lg font-semibold text-warning mb-2">⚠️ Weaknesses</h4>
                    <p class="text-text-secondary leading-relaxed">${comparison.model2.weaknesses}</p>
                </div>
            </div>
        </div>

        <!-- Overall Comparison -->
        <div class="bg-gradient-to-r from-primary/10 to-secondary/10 border border-border-color rounded-xl p-6">
            <h3 class="text-2xl font-bold text-text-primary mb-4">🎯 Overall Comparison</h3>
            <p class="text-text-secondary leading-relaxed text-lg">${comparison.overall_comparison}</p>
        </div>
    `;

    // Scroll to AI analysis section
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    fetchModels();

    // Add event listener to compare button
    const compareBtn = document.getElementById('compareBtn');
    if (compareBtn) {
        compareBtn.addEventListener('click', compareModels);
    }

    // Add event listener to AI analysis button
    const aiAnalysisBtn = document.getElementById('aiAnalysisBtn');
    if (aiAnalysisBtn) {
        aiAnalysisBtn.addEventListener('click', runAIAnalysis);
    }

    // Update button state when models are selected
    const model1Select = document.getElementById('model1');
    const model2Select = document.getElementById('model2');

    function updateButtons() {
        const model1 = model1Select.value;
        const model2 = model2Select.value;
        const canCompare = !!(model1 && model2);

        if (compareBtn) {
            compareBtn.disabled = !canCompare;
        }
        if (aiAnalysisBtn) {
            aiAnalysisBtn.disabled = !canCompare;
        }
    }

    if (model1Select) {
        model1Select.addEventListener('change', updateButtons);
    }

    if (model2Select) {
        model2Select.addEventListener('change', updateButtons);
    }

    // Initial button state
    updateButtons();
});

