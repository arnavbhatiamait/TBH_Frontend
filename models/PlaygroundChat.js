const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    id: { type: String, required: true },
    userPrompt: { type: String, required: true },
    llm1Response: { type: String, default: '' },
    llm2Response: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now }
});

const playgroundChatSchema = new mongoose.Schema({
    llm1_provider: { type: String, required: true },
    llm1_model: { type: String, required: true },
    llm2_provider: { type: String, required: true },
    llm2_model: { type: String, required: true },
    system_prompt: { type: String, default: '' },
    messages: [messageSchema],
    title: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PlaygroundChat', playgroundChatSchema);
