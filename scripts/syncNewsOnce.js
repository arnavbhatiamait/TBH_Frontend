/* Sync news once using existing service */
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const { fetchAndStoreNews } = require('../services/newsService');

(async () => {
    try {
        await connectDB();
        const result = await fetchAndStoreNews();
        const count = result?.articles?.length || 0;
        console.log(`[syncNewsOnce] Synced ${count} articles at ${new Date().toISOString()}`);
        console.log(`[syncNewsOnce] Sources: gnews=${result?.gnews_count || 0}, newsapi=${result?.newsapi_count || 0}, google_news=${result?.google_news_count || 0}`);
        process.exit(0);
    } catch (err) {
        console.error('[syncNewsOnce] Failed:', err?.message || err);
        process.exit(1);
    } finally {
        try { await mongoose.connection.close(); } catch { }
    }
})();
