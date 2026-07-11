const mongoose = require('mongoose');

const benchmarkDataSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['general', 'health', 'legal', 'finance', 'education', 'coding'],
        required: true,
        index: true
    },
    filter_by: {
        type: String,
        required: true,
        index: true
    },
    benchmark_name: {
        type: String,
        default: ''
    },
    benchmark_domains: [String],
    metrics: [String],
    models: [
        {
            rank: Number,
            model_name: String,
            organization: String,
            model_size: String,
            parameters: mongoose.Schema.Types.Mixed,
            licenses: String,
            // Dynamic fields for metrics
            scores: mongoose.Schema.Types.Mixed,
            latency_ms: Number,
            cost_per_1k_tokens: Number,
            inference_device: String,
            domains: [String],
            notes: String,
            // Additional properties for general benchmarks
            context_window: Number,
            function_calling: mongoose.Schema.Types.Mixed,
            json_mode: mongoose.Schema.Types.Mixed
        }
    ],
    raw_response: mongoose.Schema.Types.Mixed,
    fetched_at: {
        type: Date,
        default: Date.now
    },
    updated_at: {
        type: Date,
        default: Date.now
    }
});

// Create compound index for type and filter_by
benchmarkDataSchema.index({ type: 1, filter_by: 1 });

module.exports = mongoose.model('BenchmarkData', benchmarkDataSchema);
