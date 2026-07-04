# 📚 MCQ Microservices — Class 1 to Class 5

A production-ready microservices backend that serves **250+ MCQ questions** for Class 1–5 across 5 subjects: **Math, Science, English, Hindi, and GK**.

---

## 🏗️ Architecture

```
Your App / TV App / Friend's Phone
           │
           ▼
   ┌─────────────────┐
   │   API Gateway   │  :3000  ← Call only this!
   └────────┬────────┘
            │
     ┌──────┴──────┐
     ▼             ▼
┌─────────────┐ ┌──────────────┐
│  Question   │ │   Session    │
│  Service    │ │   Service    │
│   :3001     │ │   :3002      │
└─────────────┘ └──────────────┘
```

---

## ⚡ Quick Start

```bash
# 1. Install all dependencies (run once)
npm run install:all

# 2. Start all 3 services at once
npm start
```

That's it! All services start automatically. Open `http://localhost:3000` in your browser.

---

## 📡 API Endpoints (all through port 3000)

### Question Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Full route documentation |
| GET | `/health` | Service health check |
| GET | `/classes` | List all classes & question counts |
| GET | `/questions?class=1` | All questions for Class 1 |
| GET | `/questions?class=2&subject=math` | Math questions for Class 2 |
| GET | `/questions?class=3&difficulty=easy` | Easy questions for Class 3 |
| GET | `/questions/random?class=1` | 1 random question |
| GET | `/questions/random?class=2&count=5` | 5 random questions |
| GET | `/questions/random?class=3&subject=hindi` | 1 random Hindi question |
| GET | `/questions/:id` | Get question by ID |
| GET | `/questions/verify/:id?answer=XYZ` | Check if answer is correct |

### Session Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/session/start` | Start a new quiz session |
| GET | `/session/:id` | Get session state & score |
| POST | `/session/:id/answer` | Submit an answer |
| POST | `/session/:id/end` | End session & get grade |
| DELETE | `/session/:id` | Delete a session |
| GET | `/sessions` | List all active sessions |

---

## 💡 Example Calls

### Get a random question for Class 3

```bash
GET http://localhost:3000/questions/random?class=3
```

**Response:**
```json
{
  "class": "class3",
  "subject": "all",
  "count": 1,
  "questions": [
    {
      "id": "c3_s_1",
      "question": "What is the process by which plants make food called?",
      "options": ["Respiration", "Digestion", "Photosynthesis", "Absorption"],
      "answer": "Photosynthesis",
      "difficulty": "medium"
    }
  ]
}
```

---

### Start a quiz session for Class 2 Math

```bash
POST http://localhost:3000/session/start
Content-Type: application/json

{ "class": "2", "subject": "math" }
```

**Response:**
```json
{
  "message": "Session started!",
  "sessionId": "abc-123-xyz",
  "class": "class2",
  "subject": "math"
}
```

---

### Submit an answer

```bash
POST http://localhost:3000/session/abc-123-xyz/answer
Content-Type: application/json

{
  "questionId": "c2_m_1",
  "answer": "27",
  "correctAnswer": "27"
}
```

**Response:**
```json
{
  "isCorrect": true,
  "pointsEarned": 10,
  "currentScore": 10,
  "feedback": "🎉 Correct! Great job!"
}
```

---

### End session & get grade

```bash
POST http://localhost:3000/session/abc-123-xyz/end
```

**Response:**
```json
{
  "finalScore": 80,
  "totalAnswered": 10,
  "correctAnswers": 8,
  "percentage": "80%",
  "grade": "A"
}
```

---

## 📚 Question Bank Summary

| Class | Math | Science | English | Hindi | GK | Total |
|-------|------|---------|---------|-------|-----|-------|
| 1     | 10   | 10      | 10      | 10    | 10 | 50    |
| 2     | 10   | 10      | 10      | 10    | 10 | 50    |
| 3     | 10   | 10      | 10      | 10    | 10 | 50    |
| 4     | 10   | 10      | 10      | 10    | 10 | 50    |
| 5     | 10   | 10      | 10      | 10    | 10 | 50    |
| **Total** | **50** | **50** | **50** | **50** | **50** | **250** |

---

## 🗂️ Project Structure

```
micro_services/
├── package.json              ← Root (runs all services)
├── README.md
├── question-service/
│   ├── package.json
│   ├── index.js              ← Question Service (port 3001)
│   └── data/
│       └── questions.json    ← 250 MCQs (Class 1–5)
├── session-service/
│   ├── package.json
│   └── index.js              ← Session Service (port 3002)
└── api-gateway/
    ├── package.json
    └── index.js              ← API Gateway (port 3000)
```

---

## 🎯 Grading System

| Score % | Grade |
|---------|-------|
| 90–100% | A+    |
| 80–89%  | A     |
| 70–79%  | B     |
| 60–69%  | C     |
| 50–59%  | D     |
| < 50%   | F     |

Each correct answer = **10 points**.
