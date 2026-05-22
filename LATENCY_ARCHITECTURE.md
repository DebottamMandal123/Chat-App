# Latency Architecture Notes

This document explains how the chat app's message pipeline changed from the first implementation to the current lower-latency architecture. It is written as a system-design learning note, not just as project documentation.

## The Core Problem

Chat apps feel fast when the sender sees immediate feedback and the recipient receives the message quickly. The first implementation technically worked, but it made the sender wait for too much backend work before the UI changed.

In a messaging product, there are two different kinds of latency:

1. **Actual latency**: how long the server, database, storage provider, and network really take.
2. **Perceived latency**: how long the user feels they are waiting before the app responds.

Production chat apps optimize both.

## First Approach

The first working implementation used a REST endpoint for sending messages:

```text
Client
  -> POST /api/message/send/:receiverId
  -> Node/Express server
  -> optional file parsing with Multer
  -> server uploads media to Cloudinary
  -> server writes message to Postgres with Prisma
  -> server emits Socket.io event to recipient
  -> server responds to sender
  -> sender UI updates
```

For text messages, this meant the sender waited for:

```text
HTTP request
  + auth middleware
  + receiver lookup
  + conversation lookup/create
  + message insert
  + response
  + React state update
```

For image/document messages, it was worse:

```text
browser uploads file to Node
  -> Node stores file in memory
  -> Node converts file buffer to base64 Data URI
  -> Node uploads base64 data to Cloudinary
  -> Cloudinary returns URL
  -> Node writes message metadata to Postgres
  -> Node responds to browser
```

That created unnecessary work on the app server.

## Why The First Approach Was Slow

### 1. REST request per send

REST is fine for many operations, but chat messages benefit from a persistent connection. With REST, every send has request/response overhead.

Socket.io keeps one connection open, so messages can be sent through that existing channel.

### 2. Sender UI waited for server response

The old client only appended the message after the server returned the saved message. That means even if the backend took only 500ms, the app felt like it was doing nothing for 500ms.

### 3. Server handled raw media bytes

For images/documents, the server became a bottleneck:

```text
Client -> Server -> Cloudinary
```

A better path is:

```text
Client -> Cloudinary
Client -> Server with metadata only
```

The server should not sit in the middle of large file uploads unless there is a strong reason, such as virus scanning, compliance, or strict content moderation.

### 4. Base64 conversion overhead

The first upload path converted files to base64 before uploading to Cloudinary. Base64 increases payload size by roughly 33% and adds CPU/memory work.

That is especially bad for images and documents.

### 5. Too many sequential operations

The old media send flow was mostly serial:

```text
upload to server
then upload to Cloudinary
then write DB
then respond
```

Every step waited for the previous one.

## Current Approach

The current implementation separates text sending, media uploading, and message persistence.

### Text Message Flow

```text
Client creates clientMessageId
Client renders pending message immediately
Client sends message over Socket.io
Server validates sender from socket auth
Server persists message in Postgres
Server ACKs sender
Server emits message:new to recipient
Sender replaces pending message with confirmed message
```

In code, the key client behavior is:

```text
1. Generate clientMessageId
2. Add pending message to local state
3. Emit socket event
4. Reconcile when ACK returns
```

This is why text now feels much faster.

## Optimistic UI

Optimistic UI means the client updates immediately before the server confirms the operation.

For chat, this is normal production behavior.

The app now uses message statuses:

```text
sending -> sent
        -> failed
```

The message is shown immediately with `sending`. When the server ACK arrives, the pending message is replaced with the canonical server message.

This is not lying to the user. The key is to show status honestly. Real messaging apps do the same thing:

- sending clock/spinner
- single check
- double check
- read indicator
- failed retry state

## Why Client Message IDs Matter

When using optimistic UI and realtime delivery, duplicate messages become a real risk.

Example:

```text
Client sends message
Network times out before ACK
Client retries
Server receives both sends
```

Without a client-generated id, the server might create two messages.

The new schema adds:

```prisma
clientMessageId String? @unique
```

The client sends this id with the message. The server checks whether a message with that `clientMessageId` already exists. If it exists, the server returns the existing message instead of creating a duplicate.

This pattern is called **idempotency**.

## Idempotency

Idempotency means the same operation can be retried safely without creating duplicate side effects.

For messaging:

```text
same clientMessageId + same sender = same intended message
```

This is a core production design technique for unreliable networks.

## Current Media Upload Flow

The media path is now:

```text
Client requests signed Cloudinary upload params
Client uploads file directly to Cloudinary
Cloudinary returns URL and metadata
Client sends message over Socket.io with media metadata
Server writes metadata to Postgres
Server emits message to recipient
Recipient loads media from Cloudinary CDN
```

This removes the app server from the file transfer path.

## Why Direct Upload Is Faster

Old path:

```text
Client -> Node server -> Cloudinary -> Node server -> Postgres -> Client
```

New path:

```text
Client -> Cloudinary
Client -> Node server with metadata only
```

The new path improves scalability because:

- Node does not hold large files in memory.
- Node does not spend CPU converting files.
- Node does not need high upload bandwidth.
- Cloudinary/CDN handles media transfer.
- Postgres stores only metadata.

This is how most production apps handle user media.

## Why Images Still Take Longer Than Text

Text is tiny. Images are not.

Even with direct upload, an image still requires:

```text
read file from disk
upload bytes over network
Cloudinary processes/stores file
Cloudinary returns URL
message metadata is sent to server
```

So 2-3 seconds for an image can be normal depending on:

- image size
- upload bandwidth
- distance to Cloudinary upload endpoint
- Cloudinary processing time
- browser/network conditions

The next optimization would be client-side image compression before upload.

## Client-Side Image Compression

Phone images can be huge: 3MB, 8MB, 15MB, or more.

Most chat apps resize before upload. For example:

```text
Original: 4032 x 3024, 8MB
Compressed: 1600 x 1200, 400KB
```

That can reduce upload time dramatically.

A production client usually:

1. Reads the image locally.
2. Resizes it in a canvas or worker.
3. Converts to JPEG/WebP.
4. Uploads the smaller file.
5. Keeps original only if the user explicitly sends original quality.

## Socket.io Versus REST

REST is still useful for:

- login
- signup
- profile update
- fetching message history
- fetching users
- contact lookup
- generating upload signatures

Socket.io is better for:

- sending messages
- receiving messages
- typing indicators
- presence
- delivery receipts
- read receipts

The current design uses both:

```text
REST: request/response operations
Socket.io: realtime interactive operations
```

This hybrid model is common.

## Database Role

Postgres should store durable data:

- users
- conversations
- conversation members
- messages
- attachment metadata
- reactions

Postgres should not store raw files.

For media, Postgres stores:

```text
url
provider
providerAssetId
resourceType
format
width
height
sizeBytes
originalName
metadata
```

The actual bytes live in Cloudinary.

## Why Not Put Everything In The Main DB

Storing files directly in Postgres can work for small internal systems, but it is usually wrong for chat apps.

Problems:

- database grows too fast
- backups become huge
- reads become expensive
- CDN caching is harder
- app server may need to proxy downloads
- database performance can degrade

Object storage/CDN is better for file bytes.

Postgres is better for relationships and metadata.

## Realtime Delivery Path

The current realtime path is:

```text
Sender socket emits message:send
Server saves message
Server ACKs sender
Server emits message:new to recipient user room
Recipient client appends message
```

Each connected user joins a room:

```text
user:<userId>
```

That lets the server deliver directly to a user:

```text
io.to(`user:${receiverId}`).emit("message:new", message)
```

## Presence And Typing

Presence uses an in-memory map:

```text
userId -> set of socket ids
```

This works for one server process.

For multiple app servers, this should move to Redis with the Socket.io Redis adapter.

Production multi-server design:

```text
App Server A
App Server B
App Server C
       |
   Redis adapter
       |
shared socket pub/sub
```

Without Redis, users connected to different server instances may not receive events from each other.

## Current Remaining Bottlenecks

The current system is much better than the first approach, but not fully production optimized yet.

Remaining areas:

### 1. DB round trips

Message creation still does:

```text
receiver lookup
idempotency lookup
conversation lookup/create
message insert
conversation updatedAt update
```

This can be reduced.

### 2. Prisma connection management

On a real AWS deployment, use connection pooling.

Options:

- PgBouncer
- RDS Proxy
- Prisma Accelerate
- proper pool sizing

Without pooling, serverless or many Node processes can overload Postgres.

### 3. Same-region deployment

Keep these in the same region:

- app server
- Postgres
- Redis

If your app server is in Singapore but Postgres is in another region, every message pays cross-region latency.

### 4. Media upload region

Cloudinary upload endpoint may not be physically close to the user. CDN download is usually fast, but upload latency still depends on network path.

### 5. Client-side media compression

This is the biggest remaining image optimization.

## Why The App Felt Faster After The Last Fix

One small but important UI issue remained: the text input was cleared only after `await sendMessages(...)`.

That made the user feel like the app was waiting.

The fix was:

```text
clear input first
then await send
```

Combined with pending message rendering, the app responds immediately.

This is a good example of perceived latency. The server did not get faster from that change, but the interaction felt faster because the UI reacted instantly.

## Production Pattern Summary

For fast chat apps:

```text
1. Use persistent realtime connections for messages.
2. Render pending messages immediately.
3. Use client-generated ids for idempotency.
4. ACK messages from the server.
5. Store durable message data in Postgres.
6. Upload media directly to object storage/CDN.
7. Store only media metadata in the DB.
8. Show honest message states: sending, sent, failed.
9. Keep app server and DB in the same region.
10. Use Redis/socket adapter when scaling horizontally.
11. Use connection pooling for Postgres.
12. Compress media before upload.
```

## First Approach Versus Current Approach

| Area | First Approach | Current Approach |
|---|---|---|
| Text send | REST request | Socket.io event with ACK |
| Sender UI | Waited for server response | Renders pending message immediately |
| Duplicate protection | None | `clientMessageId` idempotency |
| Media upload | Client -> Node -> Cloudinary | Client -> Cloudinary direct |
| Server file handling | Multer memory + base64 | Metadata-only for normal path |
| DB file storage | Metadata only | Metadata only |
| Realtime delivery | After REST save | Built into socket send flow |
| User feedback | Delayed | `sending`, `sent`, `failed` |
| Scalability | App server bottleneck for media | Cloudinary/CDN handles media bytes |

## Mental Model

A scalable chat app separates responsibilities:

```text
Client:
  immediate UX, local pending state, direct uploads

Socket server:
  realtime coordination, auth, ACKs, routing

Postgres:
  durable source of truth

Cloudinary/object storage:
  large media bytes

Redis:
  shared ephemeral state for multi-server deployments
```

That separation is the main system-design lesson.

## What To Build Next

The next production-grade improvements should be:

1. Add image compression before Cloudinary upload.
2. Add retry button for failed messages.
3. Add delivered/read receipts.
4. Add conversation list table fields for `lastMessageAt` and `lastMessagePreview`.
5. Add Redis adapter for Socket.io.
6. Add Postgres connection pooling.
7. Add rate limits for sends and upload signatures.
8. Add file size/type validation on both client and server.
9. Add background cleanup for unused uploaded media if message creation fails.

The current app is now architecturally closer to a real messaging app, but the above items are what would push it further toward production readiness.
