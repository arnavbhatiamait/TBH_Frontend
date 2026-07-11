const mongoose = require('mongoose');

const benchmarkDetailSchema = new mongoose.Schema({
  benchmark: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  yearIntroduced: {
    type: String
  },
  domainSubjectFocus: {
    type: String
  },
  numberOfQuestions: {
    type: String
  },
  questionFormat: {
    type: String
  },
  answerFormat: {
    type: String
  },
  evaluationMethod: {
    type: String
  },
  datasetSource: {
    type: String
  },
  methodology: {
    type: String
  },
  procedure: {
    type: String
  },
  typicalLLMPerformance: {
    type: String
  },
  humanBaselinePerformance: {
    type: String
  },
  randomBaseline: {
    type: String
  },
  corePhilosophy: {
    type: String
  },
  primaryTestAspect: {
    type: String
  },
  difficultyType: {
    type: String
  },
  keyBottleneck: {
    type: String
  },
  detailedDescription: {
    type: String
  },
  datasetLink: {
    type: String
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('BenchmarkDetail', benchmarkDetailSchema);

