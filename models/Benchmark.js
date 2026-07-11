const mongoose = require('mongoose');

const benchmarkSchema = new mongoose.Schema({
  modelName: {
    type: String,
    required: true,
    trim: true
  },
  modelVersion: {
    type: String,
    required: true
  },
  provider: {
    type: String,
    required: true
  },
  parameters: {
    accuracy: {
      type: Number,
      min: 0,
      max: 100
    },
    speed: {
      type: Number,
      min: 0
    },
    tokenThroughput: {
      type: Number,
      min: 0
    },
    latency: {
      type: Number,
      min: 0
    },
    cost: {
      type: Number,
      min: 0
    },
    reasoning: {
      type: Number,
      min: 0,
      max: 100
    },
    contextWindow: {
      type: Number,
      min: 0
    },
    // Scores from data1.csv
    gpqaDiamond: {
      type: Number,
      min: 0,
      max: 100
    },
    aime2025: {
      type: Number,
      min: 0,
      max: 100
    },
    sweBench: {
      type: Number,
      min: 0,
      max: 100
    },
    humanitysLastExam: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  benchmarkDate: {
    type: Date,
    default: Date.now
  },
  testDataset: {
    type: String,
    required: true
  },
  additionalMetrics: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Benchmark', benchmarkSchema);
