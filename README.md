# VideoStream

A full-stack MERN video-sharing and creator platform with on-demand video playback, built with **Express**, **MongoDB**, **Cloudinary**, **React**, **Vite**, **Tailwind CSS**, **shadcn/ui**, and **TanStack Query**.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture Overview](#architecture-overview)
- [Folder Structure](#folder-structure)
- [Application Workflows](#application-workflows)
- [Authentication & Authorization](#authentication--authorization)
- [Video Upload & Cloudinary Integration](#video-upload--cloudinary-integration)
- [Video Engagement System](#video-engagement-system)
- [Pagination, Filtering & Sorting](#pagination-filtering--sorting)
- [API Endpoint Reference](#api-endpoint-reference)
- [Environment Variable Setup](#environment-variable-setup)
- [MongoDB Atlas Configuration](#mongodb-atlas-configuration)
- [Cloudinary Configuration](#cloudinary-configuration)
- [Installation & Startup](#installation--startup)
- [Available Scripts](#available-scripts)
- [Testing & Current Limitations](#testing--current-limitations)
- [Security Considerations](#security-considerations)
- [Future Improvements](#future-improvements)

---

## Project Overview

VideoStream provides an end-to-end video-sharing platform where creators can publish videos, manage their channel and analytics, and interact with viewers through likes, comments, playlists, subscriptions, and community posts.

It solves the core challenges of building a media-heavy web application:
- **JWT Access-Token Authentication & Refresh-Token Rotation** using HTTP-only cookies with database-backed refresh token verification.
- **Validated Media Ingestion** combining Multer size limits, binary magic-byte inspection, and automatic Cloudinary rollback on partial failures.
- **Server-Side Aggregation & Pagination** for on-demand video feeds, engagement metrics (`views`, `likesCount`, `commentsCount`), creator dashboards, and watch history.

---

## Key Features

- **Authentication & Session Persistence**: Registration (with avatar and optional cover image), login via email or username, HTTP-only cookie JWT auth, automatic 401 token refresh, and logout.
- **Home Video Feed**: Paginated video grid with search (`?query=`), sorting (`Latest`, `Most Viewed`, `Oldest`, `Longest`, `Shortest`), loading skeletons, and empty/error states.
- **Video Player & Engagement**: HTML5 video playback, session-deduplicated view tracking, watch history updates, video like/unlike toggles, and paginated newest-first comments with create/edit/delete/like support.
- **Creator Studio & Upload**: Multipart video + thumbnail upload with progress tracking, KPI dashboard (`TotalViews`, `TotalSubscribers`, `TotalVideos`, `TotalLikes`), publish/private toggle, video metadata/thumbnail editing, and deletion.
- **Channel Profiles**: Cover banner, avatar, subscriber counts, subscribe/unsubscribe toggle, inline avatar/cover updates for channel owners, and Videos/Tweets tabs.
- **Playlists, Library & Community**: Create/edit/delete playlists, save/remove videos from the player, Liked Videos, Watch History, Subscriptions list, and Community Tweets.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, shadcn/ui (Radix UI), React Router v7, Axios, TanStack Query v5, Lucide Icons, Sonner |
| **Backend** | Node.js, Express 5, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, Multer 2, `cookie-parser`, `cors` |
| **Database & Media** | MongoDB / MongoDB Atlas, Cloudinary v2 |

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["React + Vite Frontend (5173)"] -->|"Vite Proxy /api -> :8000 (Dev)"| API["Express 5 REST API (8000)"]
    API -->|"verifyJWT (HTTP-only Cookie)"| Controllers["Controllers & Aggregation Pipelines"]
    Controllers -->|"Mongoose ODM"| MongoDB[("MongoDB Atlas")]
    API -->|"Multer + Magic-Byte Validation"| Temp["backend/public/temp"]
    Temp -->|"uploadOnCloudinary / Rollback"| Cloudinary[("Cloudinary CDN")]
```

---

## Folder Structure

```text
Project/
├── .gitignore
├── BROWSER_TESTING_CHECKLIST.md
├── README.md
├── backend/
│   ├── .env.example
│   ├── .env.test.example
│   ├── .gitignore
│   ├── package.json
│   ├── tests/
│   │   └── integration.test.mjs
│   └── src/
│       ├── app.js
│       ├── constants.js
│       ├── index.js
│       ├── controllers/
│       │   ├── comment.controller.js
│       │   ├── dashboard.controller.js
│       │   ├── healthCheck.controller.js
│       │   ├── like.controller.js
│       │   ├── playlist.controller.js
│       │   ├── subscription.controller.js
│       │   ├── tweet.controller.js
│       │   ├── user.controller.js
│       │   └── video.controller.js
│       ├── db/
│       │   └── index.js
│       ├── middlewares/
│       │   ├── auth.middleware.js
│       │   ├── multer.middlewares.js
│       │   └── validation.middleware.js
│       ├── models/
│       │   ├── comment.models.js
│       │   ├── like.models.js
│       │   ├── playlist.models.js
│       │   ├── subsciption.models.js
│       │   ├── tweet.models.js
│       │   ├── user.models.js
│       │   └── video.models.js
│       ├── routes/
│       │   ├── comment.routes.js
│       │   ├── dashboard.routes.js
│       │   ├── healthcheck.routes.js
│       │   ├── like.routes.js
│       │   ├── playlist.routes.js
│       │   ├── subscription.routes.js
│       │   ├── tweet.routes.js
│       │   ├── user.routes.js
│       │   └── video.routes.js
│       └── utils/
│           ├── ApiError.js
│           ├── ApiResponse.js
│           ├── asyncHandler.js
│           ├── cloudinary.js
│           └── pagination.js
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   ├── auth.api.js
        │   ├── comment.api.js
        │   ├── dashboard.api.js
        │   ├── like.api.js
        │   ├── playlist.api.js
        │   ├── subscription.api.js
        │   ├── tweet.api.js
        │   └── video.api.js
        ├── components/
        │   ├── auth/
        │   ├── layout/
        │   ├── shared/
        │   ├── ui/
        │   └── video/
        ├── hooks/
        │   └── useAuth.js
        ├── lib/
        │   ├── axios.js
        │   ├── format.js
        │   └── utils.js
        ├── pages/
        │   ├── auth/
        │   │   ├── LoginPage.jsx
        │   │   └── RegisterPage.jsx
        │   ├── ChannelProfilePage.jsx
        │   ├── ComingSoonPage.jsx
        │   ├── CreatorDashboardPage.jsx
        │   ├── HomePage.jsx
        │   ├── LikedVideosPage.jsx
        │   ├── PlaylistDetailPage.jsx
        │   ├── PlaylistsPage.jsx
        │   ├── SubscriptionsPage.jsx
        │   ├── TweetsPage.jsx
        │   ├── UploadVideoPage.jsx
        │   ├── VideoPlayerPage.jsx
        │   └── WatchHistoryPage.jsx
```

---

## Application Workflows

### Authentication & Token Refresh Flow

```mermaid
sequenceDiagram
    participant U as User (React App)
    participant AX as Axios Interceptor
    participant API as Express /api/v1/users
    participant DB as MongoDB

    U->>API: POST /login (email or username + password)
    API->>DB: Verify password & store refreshToken
    API-->>U: Set HTTP-only cookies (accessToken, refreshToken)
    U->>API: GET /current-user (on reload)
    API-->>U: 200 User profile
    Note over AX,API: When accessToken expires (401)
    AX->>API: POST /refresh-token (refreshToken cookie)
    API->>DB: Verify & rotate refreshToken
    API-->>AX: Set new accessToken & refreshToken cookies
    AX->>API: Replay queued request
```

### Video Publishing & On-Demand Playback Workflow

```mermaid
sequenceDiagram
    participant C as Creator
    participant API as Express + Multer + Validation
    participant CL as Cloudinary
    participant DB as MongoDB
    participant V as Viewer

    C->>API: POST /videos/publish-video (video + thumbnail)
    API->>CL: Upload video (<=100MB) & thumbnail (<=5MB)
    CL-->>API: Return secure_url, public_id & duration
    API->>DB: Save Video document
    DB-->>C: 200 Created video
    V->>API: GET /videos/:videoId
    API-->>V: Return video + likesCount, commentsCount, isLiked
    V->>API: POST /videos/:videoId/view (onPlay, once per session)
    API->>DB: Atomic $inc views & $addToSet watchHistory
```

### Dedicated Backend APIs vs. Frontend-Composed Features

- **Dedicated Backend APIs**: Authentication (`/users/*`), video CRUD & feed (`/videos/*`), engagement (`/videos/:videoId/view`, `/likes/*`, `/comments/*`), playlists (`/playlists/*`), subscriptions (`/subscriptions/*`), tweets (`/tweets/*`), and creator analytics (`/dashboard/*`).
- **Frontend-Composed Behavior**:
  - **Session View Deduplication**: `VideoPlayerPage.jsx` uses a `useRef` keyed to `videoId` so pausing/resuming playback does not re-trigger `POST /videos/:videoId/view`.
  - **Video Owner & Channel Resolution on Player**: `VideoPlayerPage.jsx` resolves the video owner's username via `GET /videos?userId=...` and subscriber state via `GET /users/c/:username`.
  - **Playlist Video Details**: `PlaylistDetailPage.jsx` resolves `playlist.videos` IDs via `GET /videos/:videoId`.
  - **Subscribed Creators' Tweets Feed**: `TweetsPage.jsx` ("From Subscriptions" tab) combines `GET /subscriptions/user/:subscriberId` and `GET /tweets/user/:userId`.

---

## Authentication & Authorization

- **JWT Cookies**: `loginUser` and `refreshAccessToken` set `accessToken` and `refreshToken` as `httpOnly` cookies (`sameSite` configured via `COOKIE_SAME_SITE`, `secure` enabled in production or when `SameSite=None`).
- **Route Protection**: All application routes (except `/users/register`, `/users/login`, `/users/refresh-token`, and `/health-check`) are protected by `verifyJWT`.
- **Ownership Checks**: Video updates/deletions, publish toggles, comment edits/deletions, playlist modifications, and tweet edits/deletions verify `req.user._id` against the resource `owner`.
- **Frontend Guards**: `ProtectedRoute` restores the session via `GET /users/current-user` and redirects unauthenticated users to `/login`; `PublicOnlyRoute` redirects authenticated users to `/`.

---

## Video Upload & Cloudinary Integration

- **Per-Type Size Limits**: Configured via `MAX_IMAGE_SIZE_MB` (default `5 MB` for `avatar`, `coverImage`, `thumbnail`) and `MAX_VIDEO_SIZE_MB` (default `100 MB` for `video`).
- **MIME & Magic-Byte Validation**: `validateUploadedFiles` inspects binary file headers after Multer writes to `public/temp`:
  - **Images**: JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), WebP (`RIFF...WEBP`).
  - **Videos**: MP4/MOV (`ftyp` at offset 4), WebM (`1A 45 DF A3`).
- **Safe Cleanup & Rollback**:
  - `safeUnlink` cleans temporary files in `public/temp` after upload or on any error.
  - Multi-file uploads (`registerUser`, `publishVideo`) roll back already-uploaded Cloudinary assets if a subsequent upload or database write fails.
  - Deletions pass explicit `resource_type` (`"video"` for videos, `"image"` for thumbnails, avatars, and cover images) and store `secure_url` (`https://`).

---

## Video Engagement System

- **View Tracking**: `POST /api/v1/videos/:videoId/view` atomically increments `views` (`$inc: { views: 1 }`) and adds the video to `user.watchHistory` (`$addToSet`). `VideoPlayerPage.jsx` triggers it on `<video onPlay>` guarded by a `useRef` keyed to `videoId` so pause/resume does not double-count.
- **Likes**: `POST /api/v1/likes/toggle/video/:videoId` enforces uniqueness via MongoDB partial unique indexes (`{ video: 1, likedBy: 1 }`) and returns `{ isLiked, likesCount }`.
- **Comments**: `getVideoComments` sorts newest-first (`createdAt: -1, _id: -1`) and returns `{ comments, pagination }`. Adding or deleting a comment updates `commentsCount` in TanStack Query caches immediately without a full page reload.

---

## Pagination, Filtering & Sorting

- **`GET /api/v1/videos`**:
  - Parameters: `page` (default `1`), `limit` (default `10`, max `50`), `query` (regex-escaped search on `title` and `description`), `sortBy` (allowlisted: `createdAt`, `views`, `duration`, `title`), `sortType` (allowlisted: `asc`, `desc`), `userId` (strict 24-hex ObjectId).
  - Returns `{ videos, pagination: { page, limit, totalRecords, totalPages, hasNextPage, hasPrevPage } }` using `$facet` so `totalRecords` reflects all matching records before `$skip`/`$limit`.
- **`GET /api/v1/comments/:videoId`**:
  - Validates `page` and `limit` (`1..50`) and returns `{ comments, pagination }`.

---

## API Endpoint Reference

Base URL: `/api/v1`

### Health Check
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health-check` | Public | Server health status |

### Users & Authentication (`/users`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/users/register` | Public | Register user (`multipart/form-data`: `fullName`, `username`, `email`, `password`, `avatar`, optional `coverImage`) |
| `POST` | `/users/login` | Public | Login (`email` or `username`, `password`); sets cookies |
| `POST` | `/users/refresh-token` | Public | Rotate access & refresh tokens via cookie/body |
| `POST` | `/users/logout` | JWT | Clear auth cookies and DB `refreshToken` |
| `GET` | `/users/current-user` | JWT | Fetch authenticated user |
| `PATCH` | `/users/update-account` | JWT | Update `fullName` / `email` |
| `POST` | `/users/change-password` | JWT | Change password (`oldPassword`, `newPassword`, `confirmPassword`) |
| `PATCH` | `/users/avatar` | JWT | Replace avatar (`avatar` file) |
| `PATCH` | `/users/cover-image` | JWT | Replace cover image (`coverImage` file) |
| `GET` | `/users/c/:username` | JWT | Get channel profile, subscriber counts, `isSubscribed` |
| `GET` | `/users/history` | JWT | Get authenticated user's watch history |

### Videos (`/videos`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/videos` | JWT | Paginated published video feed with search, sort, `likesCount`, `commentsCount` |
| `POST` | `/videos/publish-video` | JWT | Upload `video` + `thumbnail` with `title` and `description` |
| `GET` | `/videos/:videoId` | JWT | Get video details with `likesCount`, `commentsCount`, `isLiked` |
| `PATCH` | `/videos/:videoId` | JWT | Update `title`, `description`, and/or `thumbnail` (owner only) |
| `DELETE` | `/videos/:videoId` | JWT | Delete video and Cloudinary assets (owner only) |
| `PATCH` | `/videos/:videoId/toggle-publish` | JWT | Toggle `isPublished` (owner only) |
| `POST` | `/videos/:videoId/view` | JWT | Increment `views` and update `watchHistory` |

### Comments (`/comments`), Likes (`/likes`), Subscriptions (`/subscriptions`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/comments/:videoId` | JWT | Paginated comments for a video (newest first) |
| `POST` | `/comments/:videoId` | JWT | Add comment (`{ comment }`) |
| `PATCH` | `/comments/comment/:commentId` | JWT | Update own comment (`{ newComment }`) |
| `DELETE` | `/comments/comment/:commentId` | JWT | Delete own comment |
| `POST` | `/likes/toggle/video/:videoId` | JWT | Toggle video like (`{ isLiked, likesCount }`) |
| `POST` | `/likes/toggle/comment/:commentId` | JWT | Toggle comment like (`{ isLiked }`) |
| `POST` | `/likes/toggle/tweet/:tweetId` | JWT | Toggle tweet like (`{ isLiked }`) |
| `GET` | `/likes/videos` | JWT | Get current user's liked videos |
| `POST` | `/subscriptions/channel/:channelId` | JWT | Subscribe / unsubscribe to channel |
| `GET` | `/subscriptions/channel/:channelId` | JWT | List channel subscribers |
| `GET` | `/subscriptions/user/:subscriberId` | JWT | List channels subscribed to by user |

### Playlists (`/playlists`), Tweets (`/tweets`), Dashboard (`/dashboard`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/playlists` | JWT | Create playlist (`{ name, description }`) |
| `GET` | `/playlists/user/:userId` | JWT | Get user's playlists |
| `GET` | `/playlists/:playlistId` | JWT | Get playlist by ID |
| `PATCH` | `/playlists/:playlistId` | JWT | Update playlist (owner only) |
| `DELETE` | `/playlists/:playlistId` | JWT | Delete playlist (owner only) |
| `PATCH` | `/playlists/add/:playlistId/:videoId` | JWT | Add video to playlist |
| `PATCH` | `/playlists/remove/:playlistId/:videoId` | JWT | Remove video from playlist |
| `POST` | `/tweets` | JWT | Create tweet (`{ tweet }`) |
| `GET` | `/tweets/user/:userId` | JWT | Get tweets for a user |
| `PATCH` | `/tweets/tweet/:tweetId` | JWT | Update own tweet (`{ new_content }`) |
| `DELETE` | `/tweets/tweet/:tweetId` | JWT | Delete own tweet |
| `GET` | `/dashboard/stats` | JWT | Get creator KPIs (`TotalVideos`, `TotalViews`, `TotalSubscribers`, `TotalLikes`) |
| `GET` | `/dashboard/videos` | JWT | Get all videos uploaded by creator |

---

## Environment Variable Setup

Create local `.env` files from the provided templates (never commit real `.env` files):

### Backend (`backend/.env` from `backend/.env.example`)

```env
PORT=8000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>
CORS_ORIGIN=http://localhost:5173
COOKIE_SAME_SITE=lax
ACCESS_TOKEN_SECRET=replace_with_strong_random_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=replace_with_strong_random_secret
REFRESH_TOKEN_EXPIRY=10d
MAX_IMAGE_SIZE_MB=5
MAX_VIDEO_SIZE_MB=100
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Optional overrides (also documented in `backend/.env.test.example` for isolated test runs):
- `DB_NAME`: Database name override (defaults to `videotube`; use `videotube_test` for testing).
- `CLOUDINARY_UPLOAD_FOLDER`: Optional Cloudinary folder prefix (e.g., `videostream-test`).

### Frontend (`frontend/.env` from `frontend/.env.example`)

```env
VITE_API_BASE_URL=/api/v1
VITE_BACKEND_URL=http://localhost:8000
```

---

## MongoDB Atlas Configuration

1. Create a MongoDB Atlas cluster and database user with read/write permissions.
2. Under **Network Access**, allow your development IP (or deployment host IPs).
3. Copy the SRV connection string (without a trailing database name, as `backend/src/db/index.js` appends `/${DB_NAME}`) into `MONGODB_URI` in `backend/.env`.
4. For isolated integration testing, create a separate database user restricted to `videotube_test` and set `DB_NAME=videotube_test` in `backend/.env.test`.

---

## Cloudinary Configuration

1. Create a Cloudinary account and open the **Dashboard**.
2. Copy **Cloud Name**, **API Key**, and **API Secret** into `backend/.env`.
3. For isolated integration testing, set `CLOUDINARY_UPLOAD_FOLDER=videostream-test` in `backend/.env.test` so test uploads stay separated from application media.

---

## Installation & Startup

### Backend

```bash
cd backend
npm install
cp .env.example .env   # Populate with your credentials
npm run dev
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `VITE_BACKEND_URL` (`http://localhost:8000`).

---

## Available Scripts

| Directory | Script | Purpose |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start Express API with `nodemon` and `dotenv` |
| `backend/` | `npm run test:integration` | Run isolated live integration tests (requires `backend/.env.test`) |
| `frontend/` | `npm run dev` | Start Vite development server |
| `frontend/` | `npm run build` | Build production bundle into `frontend/dist` |
| `frontend/` | `npm run preview` | Preview built production bundle locally |

---

## Testing & Current Limitations

### Verified Checks
- **Backend JavaScript syntax checks** (`node --check` across routes, controllers, middlewares, and utilities): **Passing**.
- **Frontend production build** (`vite build`): **Passing**.
- **HTTP-level Express integration checks** (health check, 401 auth guards, CORS allowlist/blocking): **Passing**.
- **Upload validation middleware tests** (size limits, MIME + binary magic-byte rejection, temp file cleanup): **Passing**.
- **Pagination and ObjectId validation unit tests** (`parsePaginationParams`, `validateObjectId`): **Passing**.

### Current Testing Limitations
- **MongoDB-backed integration tests** (`backend/tests/integration.test.mjs`) have **not yet been executed against a live test database** (requires a populated `backend/.env.test` with reachable MongoDB Atlas/local MongoDB).
- **Live Cloudinary upload/deletion/rollback tests** have **not yet been executed against live Cloudinary APIs**.
- **Full browser end-to-end testing** using [BROWSER_TESTING_CHECKLIST.md](./BROWSER_TESTING_CHECKLIST.md) has **not yet been completed**.

---

## Security Considerations

- **Never commit `.env` or `.env.test`**. Rotate any credentials that were ever stored in local `.env` files prior to deployment.
- **CORS & Cookies**: `CORS_ORIGIN` must explicitly list allowed frontend origins (wildcard `*` is rejected when `credentials: true`). In cross-origin HTTPS production deployments, set `NODE_ENV=production` and `COOKIE_SAME_SITE=none`.
- **Error Responses**: Production mode (`NODE_ENV=production`) suppresses internal stack traces and genericizes unexpected 500 errors.

---

## Future Improvements

- Add cascading cleanup for comments, likes, and playlist references when a video or tweet is deleted.
- Return `isLiked` and `likesCount` per comment and tweet from list endpoints so UI state persists across reloads.
- Add route-level code splitting (`React.lazy` + `Suspense`) in `frontend/src/App.jsx` to reduce the initial JS bundle size.
- Add `helmet` and `express-rate-limit` middleware for production rate limiting and security headers.
- Add pagination to personal list endpoints (`getWatchHistory`, `getLikedVideos`, `getChannelVideos`, `getUserTweets`) for large datasets.
