const mongoose = require('mongoose');

const performanceMetricSchema = new mongoose.Schema({
    metricType: {
        type: String,
        enum: ['speed', 'accuracy', 'reasoning', 'cost', 'latency', 'throughput', 'contextSize', 'thinking', 'coding'],
        required: true,
        index: true
    },
    rank: {
        type: Number,
        required: true
    },
    modelName: {
        type: String,
        required: true
    },
    score: {
        type: String,
        required: true
    },
    unit: {
        type: String,
        required: false
    },
    secondaryInfo: {
        type: String,
        required: false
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
}, {
    collection: 'performancemetrics'
});

// Update the updatedAt field before saving
performanceMetricSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('PerformanceMetric', performanceMetricSchema);
