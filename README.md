# 🗳️ Poll Rooms — Real-time Collaborative Polling

> **Create polls. Share links. Watch votes come in live.**

**Poll Rooms** is a modern, real-time polling platform built for speed and engagement. Whether you're running a team meeting, hosting a community event, or just settling a debate among friends, Poll Rooms delivers instant feedback with a premium, dark-mode experience.

---

## ✨ Key Features

### 🚀 Instant & Real-time
- **Live Updates**: Votes appear instantly for all participants via WebSocket — no page refresh needed.
- **Animated Charts**: Results bars grow smoothly in real-time as votes roll in.
- **Shareable Links**: Create a poll in seconds and share the unique URL anywhere.

### 👑 Powerful Owner Controls
- **End Poll**: Manually close voting anytime with a secure two-step confirmation.
- **Poll Timer**: Set a duration (15m, 1h, 24h, 7d) for auto-ending polls.
- **My Dashboard**: A dedicated dashboard to track all your polls (active & ended) with analytics.
- **Decision Banner**: When a poll ends, the winner is highlighted with a trophy banner.

### 🌍 Community Driven
- **Community Feed**: Discover active public polls on the home page.
- **Smart Filtering**: easily switch between **All**, **🟢 Live**, and **✅ Decided** polls.
- **Winner Badges**: See the winning option directly on decided poll cards.

### 🔒 Secure & Private
- **Private Polls**: Create link-only polls that don't appear in the community feed.
- **Vote Integrity**: One vote per user account per poll.
- **JWT Auth**: Secure authentication with bcrypt password hashing.

---

## 🔄 User Flow

![User Flow](docs/images/user-flow.png)

---

## 🏗️ System Architecture

Poll Rooms uses a WebSocket-based architecture to deliver real-time updates while maintaining data persistence in PostgreSQL.

![System Architecture](docs/images/architecture.png)

---

## 🎨 Visual Design

The interface is crafted with a **dark-mode-first** philosophy, inspired by modern SaaS aesthetics like Linear and Vercel.

| Feature | Detail |
|---------|--------|
| **Theme** | Deep dark background (`#09090b`) reduces eye strain and looks premium. |
| **Cards** | Glassmorphism effects with `backdrop-filter: blur(20px)` and subtle borders. |
| **Accents** | Indigo / Purple gradients (`#6366f1` → `#8b5cf6`) for primary actions. |
| **Typography** | Inter font with tight letter-spacing for clean readability. |
| **Motion** | Staggered animations on page load and smooth transitions for interactive elements. |



## 🛠️ Tech Stack

- **Backend**: Node.js, Express (REST API)
- **Real-time**: Socket.IO (WebSockets)
- **Database**: PostgreSQL (Neon Serverless)
- **Auth**: JWT, bcrypt
- **Frontend**: Vanilla HTML/CSS/JS (Lightweight, No Build Step)

---

## 🚀 Getting Started

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/poll-rooms.git
    cd poll-rooms
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Configure Environment**
    Create a `.env` file in the root directory:
    ```env
    DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
    JWT_SECRET=your_super_secret_key_123
    PORT=3000
    ```

4.  **Run the server**
    ```bash
    npm start
    ```
    Visit `http://localhost:3000` to start creating polls!

---

## 📡 API Reference

### Polls
- `GET /api/polls/public` - Fetch community polls (sorted by live first)
- `POST /api/polls` - Create a new poll (supports `duration` in minutes)
- `GET /api/polls/:id` - Get poll details and status
- `PATCH /api/polls/:id/end` - End a poll (Owner only)

### Votes
- `POST /api/polls/:id/vote` - Cast a vote
- `GET /api/polls/:id/check` - Check voting status for current user

---

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.


