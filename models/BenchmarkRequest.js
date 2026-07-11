const mongoose = require('mongoose');

const benchmarkRequestSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    phoneNo: {
        type: String,
        required: true,
        trim: true
    },
    organization: {
        type: String,
        trim: true,
        default: ''
    },
    usecase: {
        type: String,
        required: true,
        trim: true
    },
    modelsSelected: {
        type: String,
        trim: true,
        default: ''
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed'],
        default: 'pending'
    },
    submittedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('BenchmarkRequest', benchmarkRequestSchema);
