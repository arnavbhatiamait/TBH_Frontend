const express = require('express');
const router = express.Router();
const { fetchAndStoreLeaderboard, getLatestLeaderboard } = require('../services/leaderboardService');

// Landing page route
router.get('/', async (req, res) => {
  try {
    const leaderboard = await loadLeaderboardData();
    const homeLeaderboard = trimUseCasesForHome(leaderboard?.useCases);
    res.render('index', { homeLeaderboard });
  } catch (error) {
    console.error('Home page error:', error.message);
    const fallback = await getLatestLeaderboard();
    res.render('index', { homeLeaderboard: trimUseCasesForHome(fallback?.useCases) });
  }
});

// Benchmarks page route (now shows providers)
router.get('/benchmarks', (req, res) => {
  res.render('benchmarks');
});

// Individual provider benchmark details
router.get('/benchmark/:provider', (req, res) => {
  const provider = req.params.provider;
  res.render('benchmark-detail', { provider });
});

// Models page route
router.get('/models', (req, res) => {
  res.render('models');
});

// Compare page route
router.get('/compare', (req, res) => {
  res.render('compare');
});

// News page route
router.get('/news', (req, res) => {
  res.render('news');
});

// Model detail page route
router.get('/model/:modelName', (req, res) => {
  const modelName = req.params.modelName;
  res.render('benchmark-detail', { provider: modelName, isModel: true });
});

// Benchmark request form page
router.get('/benchmark-request', (req, res) => {
  res.render('benchmark-request');
});

// Metric detail page
router.get('/metric', (req, res) => {
  res.render('metric-detail');
});

// Reports page route
router.get('/reports', (req, res) => {
  res.render('reports');
});

// Individual report routes
router.get('/reports/celebrity-image-recognition', (req, res) => {
  res.render('report-celebrity-recognition');
});

router.get('/reports/speech-transcription', (req, res) => {
  res.render('report-speech-transcription');
});

// Playground page route
router.get('/playground', (req, res) => {
  res.render('playground');
});

async function loadLeaderboardData() {
  let leaderboard = await getLatestLeaderboard();
  if (!leaderboard || !Array.isArray(leaderboard.useCases) || leaderboard.useCases.length === 0) {
    await fetchAndStoreLeaderboard();
    leaderboard = await getLatestLeaderboard();
  }
  return leaderboard;
}

function renderLeaderboard(res, view, leaderboard, errorMessage = null) {
  res.render(view, {
    leaderboardUseCases: leaderboard?.useCases || [],
    lastUpdated: leaderboard?.fetchedAt || null,
    errorMessage
  });
}

function trimUseCasesForSummary(useCases) {
  return (useCases || []).map((useCase) => ({
    ...useCase,
    tables: (useCase.tables || []).map((table) => ({
      ...table,
      rows: Array.isArray(table.rows) ? table.rows.slice(0, 3) : []
    }))
  }));
}

function trimUseCasesForHome(useCases) {
  return (useCases || [])
    .slice(0, 3)
    .map((useCase) => ({
      ...useCase,
      tables: (useCase.tables || []).map((table) => ({
        ...table,
        rows: Array.isArray(table.rows) ? table.rows.slice(0, 2) : []
      }))
    }));
}

// Leaderboard summary page
router.get('/leaderboard', async (req, res) => {
  try {
    const leaderboard = await loadLeaderboardData();
    const trimmed = {
      ...leaderboard,
      useCases: trimUseCasesForSummary(leaderboard?.useCases)
    };
    return renderLeaderboard(res, 'leaderboard', trimmed);
  } catch (error) {
    console.error('Leaderboard page error:', error.message);
    const fallback = await getLatestLeaderboard();
    const trimmedFallback = fallback
      ? { ...fallback, useCases: trimUseCasesForSummary(fallback.useCases) }
      : fallback;
    return renderLeaderboard(res, 'leaderboard', trimmedFallback, 'Unable to load the latest leaderboard. Showing cached data if available.');
  }
});

// Leaderboard use-case detail page
router.get('/leaderboard/use-case/:key', async (req, res) => {
  try {
    const leaderboard = await loadLeaderboardData();
    const useCaseKey = req.params.key;
    const targetUseCase = leaderboard?.useCases?.find((uc) => uc.key === useCaseKey);
    const errorMessage = targetUseCase ? null : 'Use case not found. Showing fallback data.';
    return res.render('leaderboard-use-case', {
      useCase: targetUseCase,
      leaderboardUseCases: leaderboard?.useCases || [],
      lastUpdated: leaderboard?.fetchedAt || null,
      errorMessage
    });
  } catch (error) {
    console.error('Leaderboard use case page error:', error.message);
    const fallback = await getLatestLeaderboard();
    return res.render('leaderboard-use-case', {
      useCase: null,
      leaderboardUseCases: fallback?.useCases || [],
      lastUpdated: fallback?.fetchedAt || null,
      errorMessage: 'Unable to load leaderboard data right now. Showing available use cases.'
    });
  }
});

module.exports = router;
