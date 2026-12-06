# EduMentor AI — API & WebSocket Reference

Base URL: `http://localhost:5000/api`

All protected routes require:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## Health Check

- **GET** `/api/health`
  - Returns server status and active AI engine mode (`openai` or `builtin_tutor`).

---

## Authentication (`/api/auth`)

### Register Learner
- **POST** `/api/auth/register`
- Body:
  ```json
  {
    "name": "Alex Rivera",
    "email": "alex@university.edu",
    "password": "password123",
    "chatbotName": "EduMentor AI"
  }
  ```
- Response (`201 Created`): `{ "token": "...", "user": { ... } }`

### Login
- **POST** `/api/auth/login`
- Body: `{ "email": "alex@university.edu", "password": "password123" }`
- Response (`200 OK`): `{ "token": "...", "user": { ... } }`

### Current Profile
- **GET** `/api/auth/me` (Protected)
- Response (`200 OK`): `{ "user": { ... } }`

---

## Tutor Chat & History (`/api/chat`) — Protected

### List Study Sessions
- **GET** `/api/chat/conversations`
- Returns the authenticated user's conversations sorted by `lastMessageAt` descending.

### Create Study Session
- **POST** `/api/chat/conversations`
- Body: `{ "title": "Calculus Review", "subject": "Mathematics", "category": "concept" }`

### Get Session Messages
- **GET** `/api/chat/conversations/:id/messages`
- Returns `{ "conversation": { ... }, "messages": [ ... ] }`.

### Delete Study Session
- **DELETE** `/api/chat/conversations/:id`
- Deletes the conversation and all associated messages.

### Send Message (REST)
- **POST** `/api/chat/message` (Rate-limited)
- Body:
  ```json
  {
    "conversationId": "optional-existing-id",
    "content": "Explain binary search time complexity",
    "category": "coding",
    "subject": "Computer Science"
  }
  ```
- Response (`201 Created`): `{ "conversation": {...}, "userMessage": {...}, "aiMessage": {...} }`

### Rate AI Response
- **POST** `/api/chat/messages/:messageId/rate`
- Body: `{ "score": 5, "helpful": true, "feedback": "Very clear walkthrough!" }`

---

## User Personalization (`/api/user`) — Protected

### Get Preferences
- **GET** `/api/user/preferences`

### Update Preferences
- **PUT** `/api/user/preferences`
- Body (any subset):
  ```json
  {
    "chatbotName": "Prof. Ada",
    "theme": "dark",
    "defaultCategory": "concept",
    "difficultyLevel": "intermediate",
    "learningStyle": "step_by_step"
  }
  ```

---

## Admin Analytics (`/api/admin`) — Admin Only

### Overview Metrics
- **GET** `/api/admin/analytics`
- Returns:
  - `summary`: `totalUsers`, `activeUsers7d`, `totalConversations`, `totalMessages`, `totalAiResponses`, `avgResponseTimeMs`, `avgRating`, `ratedCount`, `helpfulRate`
  - `cache`: `size`, `hits`, `misses`, `hitRate`
  - `categoryBreakdown`: prompt counts per tutoring mode
  - `dailyActivity`: 7-day prompt volume
  - `recentUsers`: most recently active accounts

---

## Socket.io Real-Time Events

Connect with JWT in handshake auth:
```js
const socket = io('http://localhost:5000', { auth: { token } });
```

### Client -> Server
- `conversation:join` (`conversationId`): Joins a session room.
- `chat:send` (`{ conversationId, content, category, subject }`): Persists the prompt and triggers real-time AI response generation.

### Server -> Client
- `chat:user_message` (`{ conversation, message }`): Confirms persisted user prompt.
- `chat:typing` (`{ conversationId, isTyping }`): Live AI typing indicator.
- `chat:ai_message` (`{ conversation, message }`): Delivers persisted AI tutor response.
- `chat:error` (`{ error }`): Emitted if validation or generation fails.
