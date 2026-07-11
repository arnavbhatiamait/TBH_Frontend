const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
    title: { type: String, required: true },
    source: { type: String, default: 'Unknown' },
    published_at: { type: Date },
    description: { type: String, default: '' },
    url: { type: String, required: true }
}, { _id: false });

const newsDataSchema = new mongoose.Schema({
    count: { type: Number, default: 0 },
    gnews_count: { type: Number, default: 0 },
    newsapi_count: { type: Number, default: 0 },
    google_news_count: { type: Number, default: 0 },
    articles: { type: [articleSchema], default: [] },
    fetchedAt: { type: Date, default: Date.now }
}, {
    collection: 'news_data'
});

module.exports = mongoose.model('NewsData', newsDataSchema);
