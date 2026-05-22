# Chat App

Modern 1-to-1 chat application. The project is being migrated from the initial MongoDB/Mongoose prototype to a PostgreSQL + Prisma architecture with a redesigned React UI, Socket.io realtime messaging, Cloudinary media uploads, and Giphy GIF support.

## Current Implementation Phase

Iteration 1 is foundation work:

- Client API calls are centralized through `client/src/lib/api.ts`.
- Server environment values are centralized through `server/config/env.ts`.
- Prisma/PostgreSQL schema exists in `server/prisma/schema.prisma`.
- Server controllers are now Prisma-backed.

## Target Stack

- React, Vite, TypeScript
- Express, TypeScript
- PostgreSQL with Prisma
- Socket.io
- Cloudinary for uploaded media
- Giphy for GIF search
- Redis-ready presence/typing architecture, with an in-memory development fallback

## Local Environment

Create environment files from the examples:

```bash
cp client/.env.example client/.env
cp server/.env.example server/.env
```

Client defaults:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Server needs at least:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET_KEY=replace_me
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/chat_app?schema=public
```

## Planned Migration

Run Prisma after installing dependencies:

```bash
cd server
npm install
npm run db:generate
npm run db:migrate
```

Seed demo users for local testing:

```bash
cd server
npm run db:seed
```

Demo users:

- `mira@example.com`
- `aarav@example.com`
- `nisha@example.com`

Password for each seeded account: `password123`

Demo phone numbers:

- `+919876543210`
- `+919876543211`
- `+919876543212`

Install client realtime dependencies:

```bash
cd client
npm install
```

The client now uses `socket.io-client`; make sure `client/package-lock.json` is refreshed after install.

## Realtime Events

The Socket.io connection authenticates with the existing `jwt` cookie.

- `presence:online-users`: server emits currently online user ids.
- `message:new`: server emits a saved message to the recipient.
- `typing:start`: client emits and receives typing start events.
- `typing:stop`: client emits and receives typing stop events.
