document.addEventListener('DOMContentLoaded', () => {
    loadNews();
});

async function loadNews() {
    const container = document.getElementById('newsContainer');

    try {
        const response = await fetch('/api/news');
        if (!response.ok) {
            if (response.status === 404) {
                container.innerHTML = `
                    <div class="news-card text-center">
                        <div class="text-5xl mb-3">⏳</div>
                        <h3 class="text-xl font-semibold mb-2 text-text-primary">No news yet</h3>
                        <p class="text-text-secondary">The feed syncs daily at 6:00 AM. Check back soon.</p>
                    </div>
                `;
                return;
            }
            throw new Error('Failed to load news feed');
        }

        const data = await response.json();
        const articles = Array.isArray(data.articles) ? data.articles : [];

        updateCounts(data);
        renderArticles(container, articles, data.fetchedAt);
    } catch (error) {
        console.error('Error loading news:', error);
        container.innerHTML = `
            <div class="news-card text-center">
                <div class="text-5xl mb-3">⚠️</div>
                <h3 class="text-xl font-semibold mb-2 text-text-primary">Could not load news</h3>
                <p class="text-text-secondary">${error.message}</p>
            </div>
        `;
    }
}

function updateCounts(data) {
    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? 0;
    };

    setText('newsCount', data.count || (data.articles ? data.articles.length : 0));
    setText('newsapiCount', data.newsapi_count);
    setText('gnewsCount', data.gnews_count);
    setText('googleNewsCount', data.google_news_count);

    const lastUpdated = document.getElementById('lastUpdated');
    if (lastUpdated) {
        const updatedDate = data.fetchedAt ? new Date(data.fetchedAt) : null;
        lastUpdated.textContent = updatedDate
            ? `Last updated: ${updatedDate.toLocaleString()}`
            : 'Last updated: unavailable';
    }
}

function renderArticles(container, articles, fetchedAt) {
    if (!articles.length) {
        container.innerHTML = `
            <div class="news-card text-center">
                <div class="text-5xl mb-3">📭</div>
                <h3 class="text-xl font-semibold mb-2 text-text-primary">No articles available</h3>
                <p class="text-text-secondary">Check back after the 6:00 AM sync completes.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = articles.map((article) => {
        const description = article.description ? article.description : 'No summary available.';
        const source = article.source || 'Unknown source';
        const safeUrl = article.url || '#';

        return `
            <article class="news-card group">
                <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-secondary to-accent opacity-70"></div>
                <div class="relative flex flex-col gap-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="flex flex-wrap items-center gap-2 text-xs">
                            <span class="px-3 py-1 rounded-full bg-primary/10 text-primary font-semibold">${source}</span>
                        </div>
                        <button onclick="openBlogModal('${article.title.replace(/'/g, "\\'")}', '${safeUrl}', '${description.replace(/'/g, "\\'")}')"
                            class="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary via-secondary to-accent text-white font-semibold rounded-full shadow-md hover:shadow-lg transition text-sm whitespace-nowrap">
                            ✨ Write Blog
                        </button>
                    </div>
                    <div class="space-y-3">
                        <h3 class="text-2xl font-bold text-text-primary leading-snug group-hover:text-primary transition-colors">${article.title}</h3>
                        <p class="text-text-secondary leading-relaxed">${description}</p>
                    </div>
                    <div class="flex items-center justify-between gap-3 flex-wrap">
                        <a href="${safeUrl}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 font-semibold text-primary hover:translate-x-1 transition-transform">
                            <span>Read full article</span>
                            <span aria-hidden>↗</span>
                        </a>
                    </div>
                </div>
            </article>
        `;
    }).join('');
}

// Blog Modal Functions
let selectedPlatform = null;
let currentArticle = null;
let isFreeTopicMode = false;

function openBlogModal(title, url, description) {
    isFreeTopicMode = false;
    selectedPlatform = null;
    currentArticle = { title, url, description };

    document.getElementById('blogModal').classList.remove('hidden');
    document.getElementById('articleInfoSection').classList.remove('hidden');
    document.getElementById('topicInputSection').classList.add('hidden');
    document.getElementById('articleTitle').textContent = title;
    document.getElementById('articleDescription').textContent = description;
    document.getElementById('articleLink').href = url;
    document.getElementById('blogForm').classList.remove('hidden');
    document.getElementById('blogOutput').classList.add('hidden');

    // Reset platform buttons
    const buttons = ['platformLinkedin', 'platformBlog', 'platformNews'];
    buttons.forEach(id => {
        const btn = document.getElementById(id);
        btn.classList.remove('bg-gradient-to-r', 'from-primary', 'via-secondary', 'to-accent', 'text-white', 'border-transparent');
        btn.classList.add('text-text-primary');
    });
}

function openTopicBlogModal() {
    isFreeTopicMode = true;
    selectedPlatform = null;
    currentArticle = null;

    document.getElementById('blogModal').classList.remove('hidden');
    document.getElementById('articleInfoSection').classList.add('hidden');
    document.getElementById('topicInputSection').classList.remove('hidden');
    document.getElementById('freeBlogTopic').value = '';
    document.getElementById('freeBlogDescription').value = '';
    document.getElementById('blogForm').classList.remove('hidden');
    document.getElementById('blogOutput').classList.add('hidden');

    // Reset platform buttons
    const buttons = ['platformLinkedin', 'platformBlog', 'platformNews'];
    buttons.forEach(id => {
        const btn = document.getElementById(id);
        btn.classList.remove('bg-gradient-to-r', 'from-primary', 'via-secondary', 'to-accent', 'text-white', 'border-transparent');
        btn.classList.add('text-text-primary');
    });

    // Focus on input
    document.getElementById('freeBlogTopic').focus();
}

function closeBlogModal() {
    document.getElementById('blogModal').classList.add('hidden');
    resetBlogForm();
}

function setPlatform(platform) {
    selectedPlatform = platform;
    // Reset all buttons
    const buttons = ['platformLinkedin', 'platformBlog', 'platformNews'];
    buttons.forEach(id => {
        const btn = document.getElementById(id);
        btn.classList.remove('bg-gradient-to-r', 'from-primary', 'via-secondary', 'to-accent', 'text-white', 'border-transparent');
        btn.classList.add('text-text-primary');
    });

    // Highlight selected button
    const button = document.getElementById(`platform${platform.charAt(0).toUpperCase() + platform.slice(1)}`);
    button.classList.remove('text-text-primary');
    button.classList.add('bg-gradient-to-r', 'from-primary', 'via-secondary', 'to-accent', 'text-white', 'border-transparent');
}

async function generateBlog() {
    if (!selectedPlatform) {
        alert('Please select a platform');
        return;
    }

    let title, url, description, apiEndpoint;

    if (isFreeTopicMode) {
        title = document.getElementById('freeBlogTopic').value.trim();
        if (!title) {
            alert('Please enter a topic');
            return;
        }
        // Get description from textarea, default to 'na' if empty
        description = document.getElementById('freeBlogDescription').value.trim() || 'na';
        url = '';
        // Use new API endpoint for free topic mode
        apiEndpoint = 'http://127.0.0.1:8000/generate_ai_report_without_url/';
    } else {
        if (!currentArticle) {
            alert('No article selected');
            return;
        }
        ({ title, url, description } = currentArticle);
        // Use original API endpoint for article mode
        apiEndpoint = 'http://127.0.0.1:8000/ai_blog/';
    }

    // Capitalize first letter of platform name for API
    const platformName = selectedPlatform.charAt(0).toUpperCase() + selectedPlatform.slice(1);

    try {
        const button = event.target;
        button.textContent = '⏳ Generating...';
        button.disabled = true;

        const response = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                topic: title,
                url: url,
                platform_name: platformName,
                description: description
            })
        });

        const data = await response.json();

        if (data.status === 'success') {
            displayBlogOutput(data.blog_post);
        } else {
            alert('Error: ' + (data.message || 'Failed to generate blog'));
            button.textContent = '✨ Generate Blog Post';
            button.disabled = false;
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error generating blog: ' + error.message);
        document.querySelector('#blogForm button').textContent = '✨ Generate Blog Post';
        document.querySelector('#blogForm button').disabled = false;
    }
}

function displayBlogOutput(content) {
    document.getElementById('blogForm').classList.add('hidden');
    document.getElementById('blogOutput').classList.remove('hidden');

    // Parse markdown to HTML using marked library
    const htmlContent = marked.parse(content);
    document.getElementById('blogContent').innerHTML = `<div class="prose prose-invert max-w-none text-sm">${htmlContent}</div>`;
}

function copyBlogPost() {
    const content = document.getElementById('blogContent').innerText;
    navigator.clipboard.writeText(content).then(() => {
        const button = event.target;
        button.textContent = '✅ Copied!';
        setTimeout(() => {
            button.textContent = '📋 Copy to Clipboard';
        }, 2000);
    });
}

function resetBlogForm() {
    document.getElementById('blogForm').classList.remove('hidden');
    document.getElementById('blogOutput').classList.add('hidden');
    selectedPlatform = null;

    // Reset platform buttons
    const buttons = ['platformLinkedin', 'platformBlog', 'platformNews'];
    buttons.forEach(id => {
        const btn = document.getElementById(id);
        btn.classList.remove('bg-gradient-to-r', 'from-primary', 'via-secondary', 'to-accent', 'text-white', 'border-transparent');
        btn.classList.add('text-text-primary');
    });

    if (isFreeTopicMode) {
        document.getElementById('freeBlogTopic').value = '';
        document.getElementById('freeBlogDescription').value = '';
    }
}
