const mongoose = require('mongoose');

const benchmarkTableAnalysisSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
        trim: true
    },
    filter_by: {
        type: String,
        required: true,
        trim: true
    },
    json_data: {
        type: String,
        required: true
    },
    analysis: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    requestPayload: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    generatedAt: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true
});

benchmarkTableAnalysisSchema.index({ type: 1, filter_by: 1 }, { unique: true });

module.exports = mongoose.model('BenchmarkTableAnalysis', benchmarkTableAnalysisSchema);
