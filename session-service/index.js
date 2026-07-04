const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

// In-memory session store  (for production use Redis/MongoDB)
const sessions = {};

// ──────────────────────────────────────────
// GET /health
// ──────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ service: 'session-service', status: 'ok', port: PORT });
});

// ──────────────────────────────────────────
// POST /session/start
//   Body: { class: "1", subject: "math" }   (subject optional)
//   Creates a new session and returns sessionId
// ──────────────────────────────────────────
app.post('/session/start', (req, res) => {
  const { class: classParam, subject } = req.body;

  if (!classParam) {
    return res.status(400).json({ error: 'Provide class in request body: { "class": "1" }' });
  }

  const classKey = `class${String(classParam).replace('class', '')}`;
  const sessionId = uuidv4();

  sessions[sessionId] = {
    sessionId,
    class: classKey,
    subject: subject || 'all',
    score: 0,
    totalAnswered: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    answeredQuestions: [],   // array of { questionId, yourAnswer, correct }
    startedAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    status: 'active'
  };

  res.status(201).json({
    message: 'Session started!',
    sessionId,
    class: classKey,
    subject: subject || 'all',
    startedAt: sessions[sessionId].startedAt,
    tip: `Use GET /session/${sessionId} to view session state`
  });
});

// ──────────────────────────────────────────
// GET /session/:id  — Get session details
// ──────────────────────────────────────────
app.get('/session/:id', (req, res) => {
  const session = sessions[req.params.id];
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json(session);
});

// ──────────────────────────────────────────
// POST /session/:id/answer
//   Body: { questionId: "c2_m_1", answer: "12", correctAnswer: "12" }
//   Records the answer and updates score
// ──────────────────────────────────────────
app.post('/session/:id/answer', (req, res) => {
  const session = sessions[req.params.id];
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  if (session.status !== 'active') {
    return res.status(400).json({ error: 'Session is already ended' });
  }

  const { questionId, answer, correctAnswer } = req.body;
  if (!questionId || !answer || !correctAnswer) {
    return res.status(400).json({
      error: 'Provide: { questionId, answer, correctAnswer }'
    });
  }

  // Prevent answering the same question twice in one session
  const alreadyAnswered = session.answeredQuestions.find(
    (q) => q.questionId === questionId
  );
  if (alreadyAnswered) {
    return res.status(400).json({ error: 'Question already answered in this session' });
  }

  const isCorrect =
    String(answer).toLowerCase().trim() === String(correctAnswer).toLowerCase().trim();

  session.totalAnswered += 1;
  session.lastActivityAt = new Date().toISOString();

  if (isCorrect) {
    session.correctAnswers += 1;
    session.score += 10; // 10 points per correct answer
  } else {
    session.wrongAnswers += 1;
  }

  session.answeredQuestions.push({
    questionId,
    yourAnswer: answer,
    correctAnswer,
    isCorrect,
    answeredAt: new Date().toISOString()
  });

  res.json({
    isCorrect,
    pointsEarned: isCorrect ? 10 : 0,
    currentScore: session.score,
    totalAnswered: session.totalAnswered,
    correctAnswers: session.correctAnswers,
    wrongAnswers: session.wrongAnswers,
    feedback: isCorrect
      ? '🎉 Correct! Great job!'
      : `❌ Wrong! The correct answer was: ${correctAnswer}`
  });
});

// ──────────────────────────────────────────
// POST /session/:id/end  — End the session
// ──────────────────────────────────────────
app.post('/session/:id/end', (req, res) => {
  const session = sessions[req.params.id];
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  session.status = 'ended';
  session.endedAt = new Date().toISOString();

  const percentage =
    session.totalAnswered > 0
      ? Math.round((session.correctAnswers / session.totalAnswered) * 100)
      : 0;

  let grade = 'F';
  if (percentage >= 90) grade = 'A+';
  else if (percentage >= 80) grade = 'A';
  else if (percentage >= 70) grade = 'B';
  else if (percentage >= 60) grade = 'C';
  else if (percentage >= 50) grade = 'D';

  res.json({
    message: 'Session ended',
    sessionId: session.sessionId,
    class: session.class,
    subject: session.subject,
    finalScore: session.score,
    totalAnswered: session.totalAnswered,
    correctAnswers: session.correctAnswers,
    wrongAnswers: session.wrongAnswers,
    percentage: `${percentage}%`,
    grade,
    startedAt: session.startedAt,
    endedAt: session.endedAt
  });
});

// ──────────────────────────────────────────
// DELETE /session/:id  — Remove session
// ──────────────────────────────────────────
app.delete('/session/:id', (req, res) => {
  if (!sessions[req.params.id]) {
    return res.status(404).json({ error: 'Session not found' });
  }
  delete sessions[req.params.id];
  res.json({ message: 'Session deleted' });
});

// ──────────────────────────────────────────
// GET /sessions  — List all active sessions
// ──────────────────────────────────────────
app.get('/sessions', (req, res) => {
  const list = Object.values(sessions).map((s) => ({
    sessionId: s.sessionId,
    class: s.class,
    subject: s.subject,
    score: s.score,
    status: s.status,
    startedAt: s.startedAt
  }));
  res.json({ total: list.length, sessions: list });
});

app.listen(PORT, () => {
  console.log(`✅  Session Service running on http://localhost:${PORT}`);
  console.log(`     POST /session/start    — start a new session`);
  console.log(`     GET  /session/:id      — get session state`);
  console.log(`     POST /session/:id/answer — submit an answer`);
  console.log(`     POST /session/:id/end  — end and get grade`);
});
