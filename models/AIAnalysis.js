const mongoose = require('mongoose');

const aiAnalysisSchema = new mongoose.Schema({
    modelNames: {
        type: [String],
        default: []
    },
    scores: {
        type: String,
        required: true
    },
    response: {
        type: String,
        required: true
    },
    provider: {
        type: String,
        default: ''
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Automatically update updatedAt when document is modified
aiAnalysisSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('AIAnalysis', aiAnalysisSchema);
