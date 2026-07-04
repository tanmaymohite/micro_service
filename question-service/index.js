const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Load all questions from JSON file
const allQuestions = require('./data/questions.json');

const VALID_CLASSES = ['class1', 'class2', 'class3', 'class4', 'class5'];
const VALID_SUBJECTS = ['math', 'science', 'english', 'hindi', 'gk'];

// ──────────────────────────────────────────
// Helper: Build class key from number input
// e.g.  "1" → "class1",  "class3" → "class3"
// ──────────────────────────────────────────
function resolveClassKey(classParam) {
  if (!classParam) return null;
  const key = String(classParam).trim().toLowerCase();
  if (VALID_CLASSES.includes(key)) return key;
  const numericKey = `class${key}`;
  if (VALID_CLASSES.includes(numericKey)) return numericKey;
  return null;
}

// Shuffle array (Fisher-Yates)
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ──────────────────────────────────────────
// GET /health  — Health check
// ──────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ service: 'question-service', status: 'ok', port: PORT });
});

// ──────────────────────────────────────────
// GET /questions
//   ?class=1          → all questions for class 1 (all subjects)
//   ?class=1&subject=math  → only math questions for class 1
//   ?class=1&subject=math&difficulty=easy  → filter by difficulty
// ──────────────────────────────────────────
app.get('/questions', (req, res) => {
  const { class: classParam, subject, difficulty } = req.query;

  const classKey = resolveClassKey(classParam);
  if (!classKey) {
    return res.status(400).json({
      error: 'Invalid or missing class. Use class=1 through class=5'
    });
  }

  const classData = allQuestions[classKey];
  let questions = [];

  if (subject) {
    const subjectKey = subject.toLowerCase();
    if (!VALID_SUBJECTS.includes(subjectKey)) {
      return res.status(400).json({
        error: `Invalid subject. Valid subjects: ${VALID_SUBJECTS.join(', ')}`
      });
    }
    questions = classData[subjectKey] || [];
  } else {
    // Return all subjects merged
    for (const subj of VALID_SUBJECTS) {
      if (classData[subj]) questions.push(...classData[subj]);
    }
  }

  // Optional difficulty filter
  if (difficulty) {
    questions = questions.filter(
      (q) => q.difficulty === difficulty.toLowerCase()
    );
  }

  res.json({
    class: classKey,
    subject: subject || 'all',
    total: questions.length,
    questions
  });
});

// ──────────────────────────────────────────
// GET /questions/random
//   ?class=2           → one random question from class 2
//   ?class=2&subject=hindi   → one random hindi question
//   ?class=2&count=5   → 5 random questions
// ──────────────────────────────────────────
app.get('/questions/random', (req, res) => {
  const { class: classParam, subject, count, difficulty } = req.query;

  const classKey = resolveClassKey(classParam);
  if (!classKey) {
    return res.status(400).json({
      error: 'Invalid or missing class. Use class=1 through class=5'
    });
  }

  const classData = allQuestions[classKey];
  let pool = [];

  if (subject) {
    const subjectKey = subject.toLowerCase();
    if (!VALID_SUBJECTS.includes(subjectKey)) {
      return res.status(400).json({
        error: `Invalid subject. Valid subjects: ${VALID_SUBJECTS.join(', ')}`
      });
    }
    pool = classData[subjectKey] || [];
  } else {
    for (const subj of VALID_SUBJECTS) {
      if (classData[subj]) pool.push(...classData[subj]);
    }
  }

  if (difficulty) {
    pool = pool.filter((q) => q.difficulty === difficulty.toLowerCase());
  }

  if (pool.length === 0) {
    return res.status(404).json({ error: 'No questions found for given filters' });
  }

  const shuffled = shuffle(pool);
  const limit = Math.min(parseInt(count) || 1, shuffled.length);
  const selected = shuffled.slice(0, limit);

  res.json({
    class: classKey,
    subject: subject || 'all',
    count: selected.length,
    questions: selected
  });
});

// ──────────────────────────────────────────
// GET /questions/:id  — Get question by ID
// ──────────────────────────────────────────
app.get('/questions/:id', (req, res) => {
  const { id } = req.params;
  let found = null;

  for (const classKey of VALID_CLASSES) {
    for (const subject of VALID_SUBJECTS) {
      const qs = allQuestions[classKey]?.[subject] || [];
      found = qs.find((q) => q.id === id);
      if (found) break;
    }
    if (found) break;
  }

  if (!found) {
    return res.status(404).json({ error: `Question with id '${id}' not found` });
  }

  res.json(found);
});

// ──────────────────────────────────────────
// GET /classes  — List available classes & subjects
// ──────────────────────────────────────────
app.get('/classes', (req, res) => {
  const summary = {};
  for (const classKey of VALID_CLASSES) {
    summary[classKey] = {};
    for (const subject of VALID_SUBJECTS) {
      const qs = allQuestions[classKey]?.[subject] || [];
      summary[classKey][subject] = qs.length;
    }
  }
  res.json({ classes: VALID_CLASSES, subjects: VALID_SUBJECTS, questionCount: summary });
});

// ──────────────────────────────────────────
// GET /questions/verify/:id?answer=XYZ
// Check if the given answer is correct
// ──────────────────────────────────────────
app.get('/questions/verify/:id', (req, res) => {
  const { id } = req.params;
  const { answer } = req.query;

  if (!answer) {
    return res.status(400).json({ error: 'Provide ?answer=YourAnswer' });
  }

  let found = null;
  for (const classKey of VALID_CLASSES) {
    for (const subject of VALID_SUBJECTS) {
      const qs = allQuestions[classKey]?.[subject] || [];
      found = qs.find((q) => q.id === id);
      if (found) break;
    }
    if (found) break;
  }

  if (!found) {
    return res.status(404).json({ error: `Question '${id}' not found` });
  }

  const isCorrect = found.answer.toLowerCase().trim() === answer.toLowerCase().trim();
  res.json({
    questionId: id,
    yourAnswer: answer,
    correctAnswer: found.answer,
    isCorrect
  });
});

app.listen(PORT, () => {
  console.log(`✅  Question Service running on http://localhost:${PORT}`);
  console.log(`     GET /classes          — list all classes`);
  console.log(`     GET /questions?class=1  — get all class 1 questions`);
  console.log(`     GET /questions/random?class=2 — get random question`);
});
