# Express Auth Starter

[![Node.js](https://img.shields.io/badge/node-%3E=18-green)](https://nodejs.org/)

[![Express](https://img.shields.io/badge/express-5.1.0-blue)](https://expressjs.com/)

[![MongoDB](https://img.shields.io/badge/mongo-mongoose%208.x-brightgreen)](https://mongoosejs.com/)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://chatgpt.com/c/LICENSE)

A **production-ready authentication boilerplate** for Node.js/Express applications.

Includes JWT-based authentication, refresh token rotation with per-device sessions, email verification, and password reset flows.

Use this repo as a **starter kit** to quickly integrate secure auth into any Express backend 🚀

---

## ✨ Features

* 🔐 **JWT Authentication** (access & refresh tokens)
* 🔄 **Refresh Token Rotation** with per-device sessions
* 📧 **Email Verification Flow** (send, verify, resend)
* 🔑 **Password Reset Flow** (forgot + reset)
* 👥 **Session Management** (list, revoke single, revoke all)
* 🍪 **Secure HttpOnly Cookies** for refresh tokens
* 🛡️ **Role-based Access Control** ready (extendable)
* ⚡ **MongoDB Transactions** for critical auth flows
* 🎯 **Modern Code Style** (ESM, Prettier, async/await)

---

## 🚀 Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/thesaiteja24/express-authx.git
cd express-authx
```

### 2. Install dependencies

```bash
npm install
```

### 3. Setup environment variables

Copy `.env.sample` to `.env` and configure:

```bash
cp .env.sample .env
```

Key configs:

* `PORT` → server port (default: 9999)
* `MONGO_URI` → MongoDB connection string
* `CORS_ORIGIN` → frontend URL
* `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` → random secure strings
* `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` → email credentials

### 4. Start development server

```bash
npm run dev
```

### 5. Start production server

```bash
npm start
```

---

## 📂 Project Structure

```
.
├── package.json          # Dependencies & scripts
├── public/               # Static assets
├── src/
│   ├── app.js            # Express app config
│   ├── server.js         # Entry point
│   ├── constants.js      # App constants
│   ├── database/db.js    # MongoDB connection
│   ├── controllers/      # Business logic (auth, healthCheck)
│   ├── middlewares/      # Auth, validation, error, roles
│   ├── models/           # Mongoose models (User, Session)
│   ├── routes/           # API routes
│   ├── schemas/          # Zod validation schemas
│   └── utils/            # Helpers (tokens, mailer, responses, etc.)
└── WARP.md               # Warp.dev developer guide
```

---

## 🔑 API Overview

Base URL: `/api/v1`

### Auth Routes

* `POST /auth/register` → Create account
* `POST /auth/login` → Login with email & password
* `POST /auth/logout` → Logout current session
* `POST /auth/logoutAll` → Logout all sessions
* `POST /auth/refresh` → Refresh access token

### Email Routes

* `POST /auth/send-verification`
* `POST /auth/verify-email`
* `POST /auth/resend-verification`

### Password Routes

* `POST /auth/forgot-password`
* `POST /auth/reset-password`

### Session Routes

* `GET /auth/sessions` → List active sessions
* `DELETE /auth/sessions/:id` → Revoke single session

---

## 🛠️ Tech Stack

* **Node.js + Express 5**
* **MongoDB + Mongoose 8**
* **Zod** for validation
* **JWT** for authentication
* **Bcrypt** for password hashing
* **Nodemailer** for emails
* **Prettier** for code formatting

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss.

---

## 📜 License

MIT License © 2025
