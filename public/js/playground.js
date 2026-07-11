// Theme initialization for playground
function initializeThemeForPlayground() {
    const themeToggle = document.getElementById('theme-toggle');
    const sunIcon = document.getElementById('sun-icon');
    const moonIcon = document.getElementById('moon-icon');

    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('theme') || 'light';
    setThemeForPlayground(savedTheme);

    // Toggle theme on button click
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.body.classList.contains('dark') ? 'dark' : 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            setThemeForPlayground(newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }

    function setThemeForPlayground(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark');
            document.documentElement.classList.remove('light');
            if (sunIcon) sunIcon.classList.add('hidden');
            if (moonIcon) moonIcon.classList.remove('hidden');
        } else {
            document.body.classList.remove('dark');
            document.documentElement.classList.add('light');
            if (sunIcon) sunIcon.classList.remove('hidden');
            if (moonIcon) moonIcon.classList.add('hidden');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Initialize theme first to match site-wide settings
    initializeThemeForPlayground();

    const provider1 = document.getElementById('provider1');
    const provider2 = document.getElementById('provider2');
    const model1 = document.getElementById('model1');
    const model2 = document.getElementById('model2');
    const systemPrompt = document.getElementById('systemPrompt');
    const userPrompt = document.getElementById('userPrompt');
    const form = document.getElementById('playgroundForm');
    const statusText = document.getElementById('statusText');
    const messagesContainer = document.getElementById('messagesContainer');
    const historyList = document.getElementById('historyList');
    const refreshHistory = document.getElementById('refreshHistory');
    const newChatBtn = document.getElementById('newChat');

    let providerMap = {};
    let currentChatId = null;

    async function fetchProviders() {
        try {
            statusText.textContent = 'Loading providers...';
            const res = await fetch('/api/playground/providers');
            if (!res.ok) throw new Error('Failed to load providers');
            providerMap = await res.json();
            populateProviders(provider1);
            populateProviders(provider2);
            statusText.textContent = '';
        } catch (err) {
            console.error(err);
            statusText.textContent = 'Error loading providers';
        }
    }

    function populateProviders(selectEl) {
        selectEl.innerHTML = '<option value="">Select provider</option>';
        Object.keys(providerMap).forEach(key => {
            const opt = document.createElement('option');
            opt.value = key;
            opt.textContent = key;
            selectEl.appendChild(opt);
        });
    }

    function populateModels(selectEl, provider) {
        selectEl.innerHTML = '<option value="">Select model</option>';
        const models = providerMap[provider] || [];
        models.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            selectEl.appendChild(opt);
        });
    }

    provider1.addEventListener('change', () => populateModels(model1, provider1.value));
    provider2.addEventListener('change', () => populateModels(model2, provider2.value));

    function renderMessages(messages) {
        messagesContainer.innerHTML = '';
        if (!messages || !messages.length) {
            messagesContainer.innerHTML = '<div class="text-center text-text-secondary text-sm py-12">Start a conversation by asking both models a question.</div>';
            return;
        }

        messages.forEach((msg, index) => {
            console.log(`Rendering message ${index}:`, msg);
            const messageBlock = document.createElement('div');
            messageBlock.className = 'space-y-4 animate-fadeIn';
            messageBlock.style.animationDelay = `${index * 50}ms`;

            // Render user prompt
            const userDiv = document.createElement('div');
            userDiv.className = 'bg-primary/15 border border-primary/30 rounded-xl p-4 ml-12 max-w-2xl';
            userDiv.innerHTML = `
                <div class="text-xs text-primary font-semibold mb-2 uppercase tracking-wide">You</div>
                <div class="text-sm text-text-primary leading-relaxed">${escapeHtml(msg.userPrompt || '')}</div>
            `;
            messageBlock.appendChild(userDiv);

            // Render model responses
            const responsesDiv = document.createElement('div');
            responsesDiv.className = 'grid grid-cols-1 lg:grid-cols-2 gap-5 mt-4';

            // Model A Response
            const model1Div = document.createElement('div');
            model1Div.className = 'bg-gradient-to-br from-card-bg to-card-bg/80 border border-primary/20 rounded-xl p-5 hover:border-primary/40 transition min-h-fit';
            const response1 = msg.llm1Response || 'No response';
            model1Div.innerHTML = `
                <div class="flex items-center gap-2 mb-4 pb-3 border-b border-border-color">
                    <span class="w-3 h-3 bg-primary rounded-full flex-shrink-0"></span>
                    <span class="text-sm font-bold text-primary">${provider1.value || 'Model A'}</span>
                    <span class="text-xs text-text-secondary">• ${model1.value || 'Unknown'}</span>
                </div>
                <div class="markdown-content text-sm text-text-primary"></div>
            `;
            responsesDiv.appendChild(model1Div);
            const model1Content = model1Div.querySelector('.markdown-content');
            renderMarkdown(response1, model1Content);

            // Model B Response
            const model2Div = document.createElement('div');
            model2Div.className = 'bg-gradient-to-br from-card-bg to-card-bg/80 border border-accent/20 rounded-xl p-5 hover:border-accent/40 transition min-h-fit';
            const response2 = msg.llm2Response || 'No response';
            model2Div.innerHTML = `
                <div class="flex items-center gap-2 mb-4 pb-3 border-b border-border-color">
                    <span class="w-3 h-3 bg-accent rounded-full flex-shrink-0"></span>
                    <span class="text-sm font-bold text-accent">${provider2.value || 'Model B'}</span>
                    <span class="text-xs text-text-secondary">• ${model2.value || 'Unknown'}</span>
                </div>
                <div class="markdown-content text-sm text-text-primary"></div>
            `;
            responsesDiv.appendChild(model2Div);
            const model2Content = model2Div.querySelector('.markdown-content');
            renderMarkdown(response2, model2Content);

            messageBlock.appendChild(responsesDiv);
            messagesContainer.appendChild(messageBlock);
        });

        console.log('Messages rendered successfully');

        // Auto-scroll to bottom
        setTimeout(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, 100);
    }

    function renderMarkdown(text, element) {
        try {
            if (typeof marked !== 'undefined') {
                // Parse markdown to HTML
                const rawHtml = marked.parse(text || '');
                // Sanitize HTML to prevent XSS
                const cleanHtml = typeof DOMPurify !== 'undefined' ? DOMPurify.sanitize(rawHtml) : rawHtml;
                element.innerHTML = cleanHtml;
                // Highlight code blocks if highlight.js is available
                if (typeof hljs !== 'undefined') {
                    element.querySelectorAll('pre code').forEach(codeBlock => {
                        hljs.highlightElement(codeBlock);
                    });
                }
            } else {
                // Fallback to escaped HTML if marked is not loaded
                element.textContent = text;
            }
        } catch (err) {
            console.error('Error rendering markdown:', err);
            element.textContent = text; // Fallback to plain text on error
        }
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Handle light/dark mode theme switching
    function syncThemeWithHighlight() {
        const htmlElement = document.documentElement;
        const bodyElement = document.body;
        // Check both dark class on body and light class on html
        const isDarkMode = !htmlElement.classList.contains('light') && !bodyElement.classList.contains('light');
        const darkStylesheet = document.getElementById('hljs-dark');
        const lightStylesheet = document.getElementById('hljs-light');

        if (darkStylesheet && lightStylesheet) {
            darkStylesheet.disabled = !isDarkMode;
            lightStylesheet.disabled = isDarkMode;
        }
    }

    // Watch for theme changes on both body and html elements
    const observer = new MutationObserver(() => {
        syncThemeWithHighlight();
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!provider1.value || !provider2.value || !model1.value || !model2.value || !userPrompt.value.trim()) {
            statusText.textContent = 'Please select both providers/models and enter a prompt.';
            return;
        }

        const userInputValue = userPrompt.value.trim();
        userPrompt.value = '';
        statusText.textContent = 'Sending...';

        try {
            const payload = {
                llm1_provider: provider1.value,
                llm2_provider: provider2.value,
                llm1: model1.value,
                llm2: model2.value,
                system_prompt: systemPrompt.value.trim(),
                user_prompt: userInputValue,
                chatId: currentChatId
            };

            const res = await fetch('/api/playground/compare', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.message || 'Compare failed');
            }

            const data = await res.json();
            currentChatId = data.chatId;

            // Fetch and display the full chat
            await loadAndDisplayChat(currentChatId);
            statusText.textContent = 'Message sent';
            setTimeout(() => statusText.textContent = '', 2000);

            // Refresh history
            await loadHistory();
        } catch (err) {
            console.error(err);
            statusText.textContent = `Error: ${err.message}`;
        }
    });

    async function loadAndDisplayChat(chatId) {
        try {
            const res = await fetch(`/api/playground/history/${chatId}`);
            if (!res.ok) throw new Error('Failed to load chat');
            const chat = await res.json();

            // Set models if not already set
            if (!provider1.value) {
                provider1.value = chat.llm1_provider;
                populateModels(model1, chat.llm1_provider);
                model1.value = chat.llm1_model;
            }
            if (!provider2.value) {
                provider2.value = chat.llm2_provider;
                populateModels(model2, chat.llm2_provider);
                model2.value = chat.llm2_model;
            }

            // Set system prompt if not already set
            if (!systemPrompt.value) {
                systemPrompt.value = chat.system_prompt || '';
            }

            // Render all messages
            renderMessages(chat.messages || []);
        } catch (err) {
            console.error(err);
            statusText.textContent = err.message;
        }
    }

    async function loadHistory() {
        try {
            const res = await fetch('/api/playground/history');
            if (!res.ok) throw new Error('Failed to load history');
            const items = await res.json();
            renderHistory(items);
        } catch (err) {
            console.error(err);
            historyList.innerHTML = '<div class="text-red-500 text-xs">Error loading history.</div>';
        }
    }

    function renderHistory(items) {
        if (!items || !items.length) {
            historyList.innerHTML = '<div class="text-text-secondary text-xs text-center py-4">No history yet.</div>';
            return;
        }
        historyList.innerHTML = items.map(item => {
            const title = item.title || 'Untitled';
            const ts = item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            const isActive = currentChatId === item._id ? 'border-primary bg-dark-bg/50' : '';
            return `
                <button class="text-left bg-dark-bg border border-border-color rounded-lg p-3 hover:border-primary transition text-xs w-full ${isActive}" data-chat-id="${item._id}">
                    <div class="text-text-secondary mb-1">${ts}</div>
                    <div class="font-semibold line-clamp-2 text-text-primary">${title.substring(0, 50)}</div>
                    <div class="text-text-secondary text-xs mt-1">📊 ${item.llm1_provider} vs ${item.llm2_provider}</div>
                </button>
            `;
        }).join('');

        // Add click listeners to history items
        document.querySelectorAll('[data-chat-id]').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = btn.getAttribute('data-chat-id');
                currentChatId = id;
                await loadAndDisplayChat(id);
                await loadHistory();
            });
        });
    }

    function clearChat() {
        currentChatId = null;
        provider1.value = '';
        provider2.value = '';
        model1.innerHTML = '<option value="">Select model</option>';
        model2.innerHTML = '<option value="">Select model</option>';
        systemPrompt.value = '';
        userPrompt.value = '';
        messagesContainer.innerHTML = '<div class="text-center text-text-secondary text-sm py-8">Start a conversation by asking both models a question.</div>';
        statusText.textContent = '';
        loadHistory();
    }

    refreshHistory.addEventListener('click', loadHistory);
    newChatBtn.addEventListener('click', clearChat);

    // Initialize providers and theme
    fetchProviders();
    loadHistory();
    syncThemeWithHighlight(); // Sync theme on page load
});
