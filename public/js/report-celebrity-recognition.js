// Load and display celebrity recognition report data
async function loadReportData() {
    try {
        const response = await fetch('/data/celebrity-recognition-data.json');
        const data = await response.json();

        // Populate sections
        populateExecutiveSummary(data);
        populateErrorAnalysis(data);
        populateHighlights(data);
        populateUseCases(data);
        populateDetailedMetrics(data);

        // Initialize charts
        initializeCharts(data);
    } catch (error) {
        console.error('Error loading report data:', error);
    }
}

function populateExecutiveSummary(data) {
    document.getElementById('executiveSummary').textContent = data.executive_summary.overview;
    document.getElementById('keyFinding').textContent = data.executive_summary.key_finding;
}

function populateErrorAnalysis(data) {
    const fpContainer = document.getElementById('falsePositiveContainer');
    const fnContainer = document.getElementById('falseNegativeContainer');

    fpContainer.innerHTML = data.error_analysis.false_positive_rate.map(item => `
        <div class="flex items-start gap-3">
            <div class="flex-1">
                <div class="font-semibold text-text-primary">${item.model}</div>
                <div class="text-sm text-text-secondary">${item.description}</div>
            </div>
            <div class="text-right">
                <div class="text-xl font-bold text-red-500">${item.rate}%</div>
            </div>
        </div>
    `).join('');

    fnContainer.innerHTML = data.error_analysis.false_negative_rate.map(item => `
        <div class="flex items-start gap-3">
            <div class="flex-1">
                <div class="font-semibold text-text-primary">${item.model}</div>
                <div class="text-sm text-text-secondary">${item.description}</div>
            </div>
            <div class="text-right">
                <div class="text-xl font-bold text-red-500">${item.rate}%</div>
            </div>
        </div>
    `).join('');
}

function populateHighlights(data) {
    const highlightsList = document.getElementById('highlightsList');
    highlightsList.innerHTML = data.conclusions.highlights.map(highlight => `
        <li class="flex gap-3">
            <span class="text-primary font-bold">✓</span>
            <span class="text-text-secondary">${highlight}</span>
        </li>
    `).join('');

    const futureList = document.getElementById('futureList');
    futureList.innerHTML = data.conclusions.future_considerations.map(item => `
        <li class="flex gap-3">
            <span class="text-secondary font-bold">→</span>
            <span class="text-text-secondary">${item}</span>
        </li>
    `).join('');

    document.getElementById('recommendationText').textContent = data.conclusions.recommendation;
}

function populateUseCases(data) {
    const choiceAIContainer = document.getElementById('choiceAIUseCases');
    choiceAIContainer.innerHTML = data.use_cases.choice_ai.map(uc => `
        <div class="use-case-card">
            <div class="font-semibold text-text-primary mb-2">${uc.usecase}</div>
            <span class="recommendation-badge recommended">${uc.suitability}</span>
            <p class="text-xs text-text-secondary mt-2">${uc.reason}</p>
        </div>
    `).join('');

    const awsContainer = document.getElementById('awsUseCases');
    awsContainer.innerHTML = data.use_cases.aws_rekognition.map(uc => `
        <div class="use-case-card">
            <div class="font-semibold text-text-primary mb-2">${uc.usecase}</div>
            <span class="recommendation-badge ${uc.suitability.includes('Recommended') ? 'recommended' : 'not-recommended'}">${uc.suitability}</span>
            <p class="text-xs text-text-secondary mt-2">${uc.reason}</p>
        </div>
    `).join('');

    const geminiContainer = document.getElementById('geminiUseCases');
    geminiContainer.innerHTML = data.use_cases.gemini.map(uc => `
        <div class="use-case-card">
            <div class="font-semibold text-text-primary mb-2">${uc.usecase}</div>
            <span class="recommendation-badge not-recommended">${uc.suitability}</span>
            <p class="text-xs text-text-secondary mt-2">${uc.reason}</p>
        </div>
    `).join('');
}

function populateDetailedMetrics(data) {
    const tableBody = document.getElementById('detailedTableBody');
    const metrics = [
        { label: 'Overall Accuracy', choice_ai: '94%', aws: '72%', gemini: '8%' },
        { label: 'Error Rate', choice_ai: '5.8%', aws: '22.5%', gemini: '91.2%' },
        { label: 'Stability Score', choice_ai: '96', aws: '68', gemini: '12' },
        { label: 'False Positive Rate', choice_ai: '2.1%', aws: '8.5%', gemini: '45.8%' },
        { label: 'False Negative Rate', choice_ai: '3.7%', aws: '14.0%', gemini: '89.5%' },
        { label: 'Structured Data Accuracy', choice_ai: '96%', aws: '78%', gemini: '12%' },
        { label: 'Unstructured Data Accuracy', choice_ai: '92%', aws: '65%', gemini: '4%' }
    ];

    tableBody.innerHTML = metrics.map(m => `
        <tr>
            <td class="font-semibold">${m.label}</td>
            <td><span class="text-indigo-500 font-bold">${m.choice_ai}</span></td>
            <td><span class="text-amber-500 font-bold">${m.aws}</span></td>
            <td><span class="text-red-500 font-bold">${m.gemini}</span></td>
        </tr>
    `).join('');
}

function initializeCharts(data) {
    const chartCanvas = document.getElementById('overallChart');
    const categoryCanvas = document.getElementById('categoryChart');
    const stabilityCanvas = document.getElementById('stabilityChart');

    // Overall Performance Chart
    new Chart(chartCanvas, {
        type: 'radar',
        data: {
            labels: ['Accuracy', 'Stability', 'Reliability', 'Performance', 'Usability'],
            datasets: [
                {
                    label: 'Choice AI',
                    data: [94, 96, 95, 98, 96],
                    borderColor: 'rgb(99, 102, 241)',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderWidth: 2,
                    pointBackgroundColor: 'rgb(99, 102, 241)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                },
                {
                    label: 'AWS Rekognition',
                    data: [72, 68, 65, 70, 68],
                    borderColor: 'rgb(245, 158, 11)',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 2,
                    pointBackgroundColor: 'rgb(245, 158, 11)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                },
                {
                    label: 'Gemini',
                    data: [8, 12, 5, 10, 6],
                    borderColor: 'rgb(239, 68, 68)',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 2,
                    pointBackgroundColor: 'rgb(239, 68, 68)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: 'rgb(203, 213, 225)',
                        font: { size: 13, weight: '600' }
                    }
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: 'rgb(203, 213, 225)',
                        backdropColor: 'rgba(0, 0, 0, 0)'
                    },
                    grid: {
                        color: 'rgba(51, 65, 85, 0.3)'
                    }
                }
            }
        }
    });

    // Performance by Category Chart
    const categories = data.performance_categories.accuracy_by_category;
    new Chart(categoryCanvas, {
        type: 'bar',
        data: {
            labels: categories.map(c => c.category),
            datasets: [
                {
                    label: 'Choice AI',
                    data: categories.map(c => c.choice_ai),
                    backgroundColor: 'rgba(99, 102, 241, 0.8)',
                    borderColor: 'rgb(99, 102, 241)',
                    borderWidth: 1
                },
                {
                    label: 'AWS Rekognition',
                    data: categories.map(c => c.aws_rekognition),
                    backgroundColor: 'rgba(245, 158, 11, 0.8)',
                    borderColor: 'rgb(245, 158, 11)',
                    borderWidth: 1
                },
                {
                    label: 'Gemini',
                    data: categories.map(c => c.gemini),
                    backgroundColor: 'rgba(239, 68, 68, 0.8)',
                    borderColor: 'rgb(239, 68, 68)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: { color: 'rgb(203, 213, 225)', font: { size: 13, weight: '600' } }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: { color: 'rgb(203, 213, 225)' },
                    grid: { color: 'rgba(51, 65, 85, 0.3)' }
                },
                x: {
                    ticks: { color: 'rgb(203, 213, 225)' },
                    grid: { color: 'rgba(51, 65, 85, 0.3)' }
                }
            }
        }
    });

    // Stability Analysis Chart
    const stabilityMetrics = data.stability_analysis.metrics;
    new Chart(stabilityCanvas, {
        type: 'bar',
        data: {
            labels: stabilityMetrics.map(m => m.metric),
            datasets: [
                {
                    label: 'Choice AI',
                    data: stabilityMetrics.map(m => m.choice_ai),
                    backgroundColor: 'rgba(99, 102, 241, 0.8)',
                    borderColor: 'rgb(99, 102, 241)',
                    borderWidth: 1
                },
                {
                    label: 'AWS Rekognition',
                    data: stabilityMetrics.map(m => m.aws_rekognition),
                    backgroundColor: 'rgba(245, 158, 11, 0.8)',
                    borderColor: 'rgb(245, 158, 11)',
                    borderWidth: 1
                },
                {
                    label: 'Gemini',
                    data: stabilityMetrics.map(m => m.gemini),
                    backgroundColor: 'rgba(239, 68, 68, 0.8)',
                    borderColor: 'rgb(239, 68, 68)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: { color: 'rgb(203, 213, 225)', font: { size: 13, weight: '600' } }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: { color: 'rgb(203, 213, 225)' },
                    grid: { color: 'rgba(51, 65, 85, 0.3)' }
                },
                x: {
                    ticks: { color: 'rgb(203, 213, 225)' },
                    grid: { color: 'rgba(51, 65, 85, 0.3)' }
                }
            }
        }
    });
}

// Theme initialization
function initializeTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const sunIcon = document.getElementById('sun-icon');
    const moonIcon = document.getElementById('moon-icon');

    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.body.classList.contains('dark') ? 'dark' : 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            setTheme(newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }

    function setTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark');
            document.documentElement.classList.remove('light');
            if (sunIcon) sunIcon.classList.add('hidden');
            if (moonIcon) moonIcon.classList.remove('hidden');
        } else {
            document.body.classList.remove('dark');
            document.documentElement.classList.add('light');
            if (sunIcon) sunIcon.classList.remove('hidden');
            if (moonIcon) moonIcon.classList.add('hidden');
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    loadReportData();
});
