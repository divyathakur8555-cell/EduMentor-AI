# EduMentor AI — Real-Time Educational AI Tutor Chatbot

**EduMentor AI** is a full-stack, real-time AI-powered educational tutor built with **Next.js**, **Tailwind CSS**, **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **Socket.io**, and **OpenAI GPT** (with a built-in adaptive tutor fallback mode so the application works out-of-the-box even without an OpenAI key).

---

## Core Features

1. **JWT User Authentication & Role Support**
   - Secure registration and login with `bcryptjs` password hashing and JWT bearer tokens.
   - The first registered account is automatically assigned the `admin` role for immediate access to the analytics dashboard.
2. **Real-Time Tutoring Interface (WebSockets + REST Fallback)**
   - Sleek responsive UI built with Tailwind CSS supporting Light & Dark themes.
   - Bi-directional live chat over **Socket.io** with real-time typing indicators and automatic REST fallback.
3. **Specialized Educational Tutor Engine**
   - Supports 6 tutoring modes: `concept`, `problem_solver`, `quiz`, `exam_prep`, `coding`, and `casual`.
   - Adapts responses to the learner's chosen academic subject, difficulty level (`beginner`, `intermediate`, `advanced`), and pedagogical style (`step_by_step`, `visual`, `concise`, `socratic`).
   - Uses OpenAI (`OPENAI_API_KEY`) when configured, or falls back seamlessly to the built-in adaptive tutor engine.
4. **Persistent Study History (MongoDB)**
   - Conversations and messages are indexed and stored in MongoDB so learners can revisit or delete past study sessions.
5. **Personalization & Response Ratings**
   - Learners can customize their AI tutor's name, theme, default tutoring mode, difficulty, and teaching style.
   - Inline thumbs-up/down and 1–5 star ratings with written feedback on every AI explanation.
6. **Security, Rate Limiting & Caching**
   - `helmet` security headers, CORS protection, input validation middleware, endpoint-specific rate limiters, and an in-memory TTL/LRU response cache for repeated conceptual queries.
7. **Admin Panel & Analytics**
   - Tracks total and 7-day active learners, session counts, average AI response latency, cache hit rate, category usage breakdown, and response ratings.

---

## Project Architecture

```text
/chatbot-app
 ├── frontend (Next.js)
 │   ├── pages          (_app.js, _document.js, index.js, login.js, register.js, chat.js, settings.js, admin.js)
 │   ├── components     (AuthContext.js, ProtectedRoute.js, Navbar.js, Sidebar.js, MessageBubble.js, TypingIndicator.js, ChatInput.js, RatingModal.js)
 │   ├── styles         (globals.css)
 │   ├── utils          (auth.js, constants.js, formatters.js)
 │   └── services       (api.js, authService.js, chatService.js, socketService.js, adminService.js)
 │
 ├── backend (Node.js + Express.js)
 │   ├── routes         (authRoutes.js, chatRoutes.js, userRoutes.js, adminRoutes.js)
 │   ├── models         (User.js, Conversation.js, Message.js, AnalyticsEvent.js)
 │   ├── controllers    (authController.js, chatController.js, userController.js, adminController.js)
 │   ├── middleware     (auth.js, admin.js, validate.js, rateLimiter.js, errorHandler.js)
 │   ├── services       (aiService.js, cacheService.js, chatService.js, socketService.js)
 │   ├── config         (db.js, env.js)
 │   └── tests          (core.test.js)
 ├── API_DOCS.md
 └── README.md
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 18+ (tested on Node 26)
- MongoDB (local instance or MongoDB Atlas connection string)
- Optional: OpenAI API key

### 1. Configure Environment Variables

**Backend** (`backend/.env` from `backend/.env.example`):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/edumentor_chatbot
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:3000
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

**Frontend** (`frontend/.env.local` from `frontend/.env.example`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

### 2. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Run the Application

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

Open `http://localhost:3000` in your browser. Register the first user account to unlock both the study chat workspace and the Admin Analytics dashboard.

### 4. Run Backend Tests

```bash
cd backend
npm test
```

---

## Deployment Guide

- **Frontend (Vercel):** Import `chatbot-app/frontend`, set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` to your deployed backend URL, and deploy.
- **Backend (Render / Railway / AWS):** Deploy `chatbot-app/backend` with `npm start`, configuring `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), and `OPENAI_API_KEY`.
- **Database (MongoDB Atlas):** Create a cluster, whitelist your backend host, and supply the SRV connection string in `MONGO_URI`.

---

## Future Enhancements

- Multilingual tutoring with automatic translation between learner language and target study language.
- Voice interaction (Web Speech API / Whisper speech-to-text and TTS read-aloud for accessibility).
- Google Calendar integration for spaced-repetition study reminders and exam countdowns.
- Custom curriculum/syllabus RAG tuning (upload PDF lecture notes or textbooks).
