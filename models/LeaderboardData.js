const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
    title: { type: String, default: '' },
    columns: { type: [String], default: [] },
    rows: { type: [mongoose.Schema.Types.Mixed], default: [] }
}, { _id: false });

const useCaseSchema = new mongoose.Schema({
    key: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    accent: { type: String, default: 'from-primary/70 via-secondary/40 to-accent/30' },
    tables: { type: [tableSchema], default: [] }
}, { _id: false });

const leaderboardSchema = new mongoose.Schema({
    useCases: { type: [useCaseSchema], default: [] },
    fetchedAt: { type: Date, default: Date.now },
    rawPayload: { type: mongoose.Schema.Types.Mixed }
}, {
    collection: 'leaderboard_data'
});

module.exports = mongoose.model('LeaderboardData', leaderboardSchema);
