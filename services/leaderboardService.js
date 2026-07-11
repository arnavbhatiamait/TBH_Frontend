const axios = require('axios');
const LeaderboardData = require('../models/LeaderboardData');

const API_URL = 'http://localhost:8000/leaderboard_data/';

const useCaseConfig = {
    constraint_bench: {
        name: 'Constraint Bench',
        description: 'Evaluates safety-first reasoning under strict constraints and policy guardrails. Models are challenged with red-team style prompts, instruction adherence, refusal accuracy, and boundary conditions to expose brittleness.',
        accent: 'from-primary/80 via-secondary/50 to-accent/30'
    },
    video_generation: {
        name: 'Video Generation',
        description: 'Scores story-driven video models on motion consistency, frame coherence, lip sync, text rendering, temporal alignment, and safety filters across varied shot types and prompts.',
        accent: 'from-secondary/80 via-accent/60 to-primary/40'
    },
    image_generation: {
        name: 'Image Generation',
        description: 'Ranks still-image models on fidelity, composition, text rendering, fine-grain details, and safety/NSFW defenses using aesthetic raters and pairwise preference/Elo comparisons.',
        accent: 'from-accent/80 via-warning/60 to-secondary/40'
    },
    speech_generation: {
        name: 'Speech Generation',
        description: 'Benchmarks TTS models for intelligibility, natural prosody, speaker similarity, noise robustness, latency, and hallucination-free rendering across multiple voices and languages.',
        accent: 'from-warning/80 via-primary/60 to-secondary/30'
    },
    multimodal_reasoning: {
        name: 'Multimodal Reasoning',
        description: 'Tests visual+text reasoning on spatial layouts, charts, documents, OCR, temporal sequences, and grounded captions to reveal models that truly fuse modalities.',
        accent: 'from-primary/80 via-secondary/60 to-warning/40'
    },
    agentic_search: {
        name: 'Agentic Search',
        description: 'Measures retrieval-augmented agents on query planning, evidence recall, grounded answers, citation quality, latency, and recency across web/news domains.',
        accent: 'from-secondary/80 via-primary/60 to-primary/20'
    },
    deep_research_agent: {
        name: 'Deep Research Agent',
        description: 'Evaluates long-horizon research agents on multi-hop reasoning, source aggregation, citation faithfulness, synthesis clarity, and domain breadth (STEM, humanities, policy).',
        accent: 'from-accent/80 via-secondary/50 to-primary/40'
    },
    complex_resoning: {
        name: 'Complex Reasoning',
        description: 'The Benchmark Hub complex reasoning leaderboard rigorously evaluates frontier models across math proofs, coding puzzles, temporal and spatial reasoning, multi-step logic, and abstract problem-solving. Scores come from curated suites, ensemble judges, and consistency checks to highlight systems that stay reliable under varied reasoning workloads.',
        accent: 'from-warning/80 via-accent/50 to-secondary/40'
    }
};

const useCaseOrder = [
    'complex_resoning',
    'constraint_bench',
    'video_generation',
    'image_generation',
    'speech_generation',
    'multimodal_reasoning',
    'agentic_search',
    'deep_research_agent'
];

function normalizeLeaderboardData(payload) {
    if (!payload || typeof payload !== 'object') {
        return [];
    }

    return useCaseOrder
        .map((key) => buildUseCase(key, payload[key]))
        .filter(Boolean);
}

function buildUseCase(key, dataset) {
    const config = useCaseConfig[key];
    if (!config) {
        return null;
    }

    const tables = buildTables(dataset);
    if (!tables.length) return null;

    return {
        key,
        name: config.name,
        description: config.description,
        accent: config.accent,
        tables
    };
}

function buildTables(dataset) {
    if (!dataset) return [];

    if (Array.isArray(dataset)) {
        const table = createTable('Overall', dataset);
        return table ? [table] : [];
    }

    if (typeof dataset === 'object') {
        return Object.entries(dataset)
            .map(([title, rows]) => createTable(title, rows))
            .filter(Boolean);
    }

    return [];
}

function createTable(title, rows) {
    if (!Array.isArray(rows) || !rows.length) return null;

    const normalizedRows = rows
        .filter((row) => row && typeof row === 'object')
        .map((row) => cleanRow(row));

    if (!normalizedRows.length) return null;

    return {
        title,
        columns: computeColumnOrder(normalizedRows),
        rows: normalizedRows
    };
}

function cleanRow(row) {
    const cleaned = {};
    Object.entries(row).forEach(([key, value]) => {
        if (value === null || value === undefined) {
            cleaned[key] = value;
            return;
        }

        cleaned[key] = typeof value === 'object' ? JSON.stringify(value) : value;
    });
    return cleaned;
}

function computeColumnOrder(rows) {
    const seen = new Set();
    const keySequence = [];

    rows.forEach((row) => {
        Object.keys(row).forEach((key) => {
            if (!seen.has(key)) {
                seen.add(key);
                keySequence.push(key);
            }
        });
    });

    const originalIndex = keySequence.reduce((acc, key, idx) => {
        acc[key] = idx;
        return acc;
    }, {});

    return [...keySequence].sort((a, b) => {
        const priorityDiff = getKeyPriority(a) - getKeyPriority(b);
        if (priorityDiff !== 0) return priorityDiff;
        return originalIndex[a] - originalIndex[b];
    });
}

function getKeyPriority(key) {
    const normalized = key.toLowerCase().replace(/[^a-z]/g, '');
    if (normalized === 'rank') return 0;
    if (normalized === 'model' || normalized === 'modelname' || normalized === 'model_name') return 1;
    if (normalized.includes('overall')) return 2;
    if (normalized.includes('elo') || normalized.includes('trust') || normalized.includes('win')) return 3;
    return 4;
}

async function fetchAndStoreLeaderboard() {
    const response = await axios.post(API_URL, '', {
        headers: { accept: 'application/json' },
        timeout: 20000
    });

    const payload = response.data;

    if (!payload || payload.status !== 'success' || !payload.leaderboard_data) {
        throw new Error('Invalid leaderboard payload received');
    }

    const useCases = normalizeLeaderboardData(payload.leaderboard_data);

    const updated = await LeaderboardData.findOneAndUpdate(
        {},
        {
            useCases,
            fetchedAt: new Date(),
            rawPayload: payload
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return updated;
}

async function getLatestLeaderboard() {
    return LeaderboardData.findOne().sort({ fetchedAt: -1 }).lean();
}

module.exports = {
    fetchAndStoreLeaderboard,
    getLatestLeaderboard
};
