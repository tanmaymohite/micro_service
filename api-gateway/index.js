const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3000;

const QUESTION_SERVICE = 'https://mcq-question-service.onrender.com';
const SESSION_SERVICE  = 'https://mcq-session-service.onrender.com';

// ── CORS: allow all origins so TV app / phone can connect ──
app.use(cors());
app.use(express.json());

// ── Request logger ──
app.use((req, _res, next) => {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.url}`);
  next();
});

// ──────────────────────────────────────────
// Root  /  —  Gateway info page
// ──────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({
    name: 'MCQ API Gateway',
    version: '1.0.0',
    description: 'Single entry point for MCQ microservices (Class 1–5)',
    services: {
      questionService: `${QUESTION_SERVICE}`,
      sessionService: `${SESSION_SERVICE}`
    },
    routes: {
      'GET  /classes':                        'List all classes and question counts',
      'GET  /questions?class=1':              'Get all questions for class 1',
      'GET  /questions?class=2&subject=math': 'Get math questions for class 2',
      'GET  /questions/random?class=3':       'Get a random question for class 3',
      'GET  /questions/random?class=3&count=5': 'Get 5 random questions',
      'GET  /questions/:id':                  'Get question by ID',
      'GET  /questions/verify/:id?answer=X':  'Verify an answer',
      'POST /session/start':                  'Start a quiz session',
      'GET  /session/:id':                    'Get session state',
      'POST /session/:id/answer':             'Submit answer to session',
      'POST /session/:id/end':               'End session and get grade',
      'GET  /health':                         'Gateway health check'
    },
    example: {
      step1: 'GET /questions/random?class=2&subject=science',
      step2: 'POST /session/start  body: { "class": "2", "subject": "science" }',
      step3: 'POST /session/:id/answer  body: { "questionId": "...", "answer": "...", "correctAnswer": "..." }',
      step4: 'POST /session/:id/end'
    }
  });
});

// ──────────────────────────────────────────
// GET /health  — Combined health check
// Pings all downstream services and reports
// ──────────────────────────────────────────
app.get('/health', async (_req, res) => {
  const checkService = async (name, url) => {
    const start = Date.now();
    try {
      const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(5000) });
      const data = await response.json();
      return { name, status: 'ok', url, responseTimeMs: Date.now() - start, detail: data };
    } catch (err) {
      return { name, status: 'down', url, responseTimeMs: Date.now() - start, error: err.message };
    }
  };

  const [questionHealth, sessionHealth] = await Promise.all([
    checkService('question-service', QUESTION_SERVICE),
    checkService('session-service', SESSION_SERVICE)
  ]);

  const allOk = questionHealth.status === 'ok' && sessionHealth.status === 'ok';

  res.status(allOk ? 200 : 503).json({
    gateway: 'ok',
    overallStatus: allOk ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    services: [questionHealth, sessionHealth]
  });
});

// ──────────────────────────────────────────
// Proxy /classes  →  Question Service
// ──────────────────────────────────────────
app.use(
  '/classes',
  createProxyMiddleware({
    target: QUESTION_SERVICE,
    changeOrigin: true
  })
);

// ──────────────────────────────────────────
// Proxy /questions/*  →  Question Service
// ──────────────────────────────────────────
app.use(
  '/questions',
  createProxyMiddleware({
    target: QUESTION_SERVICE,
    changeOrigin: true
  })
);

// ──────────────────────────────────────────
// Proxy /session/*  →  Session Service
// Proxy /sessions   →  Session Service
// ──────────────────────────────────────────
app.use(
  ['/session', '/sessions'],
  createProxyMiddleware({
    target: SESSION_SERVICE,
    changeOrigin: true
  })
);

// ── 404 handler ──
app.use((_req, res) => {
  res.status(404).json({
    error: 'Route not found. Visit GET / for the full route list.'
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀  API Gateway running on http://localhost:${PORT}`);
  console.log(`     All requests go through this single URL.`);
  console.log(`     → Proxying /questions to Question Service (:3001)`);
  console.log(`     → Proxying /session   to Session Service  (:3002)`);
  console.log(`\n     Open http://localhost:${PORT} in browser for full route list.\n`);
});
