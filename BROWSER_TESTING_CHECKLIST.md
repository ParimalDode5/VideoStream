# VideoStream — Browser E2E Testing Checklist

Run both servers locally against an isolated test/staging database:

```bash
# Terminal 1 (Backend)
cd backend && npm run dev

# Terminal 2 (Frontend)
cd frontend && npm run dev
```

Open `http://localhost:5173` with **Browser DevTools → Console & Network** open.

## 1. Authentication & Persistence
- [ ] Visit `/` while signed out → redirected to `/login`.
- [ ] Navigate to `/register`, upload an avatar (and optional cover image), submit → `POST /api/v1/users/register` returns `201`, toast confirms creation, redirects to `/login`.
- [ ] Login with invalid password → `401` toast shown, no crash.
- [ ] Login with valid email/username + password → `POST /api/v1/users/login` sets HTTP-only cookies, redirects to `/`.
- [ ] Hard-refresh the page (`F5`) → `GET /api/v1/users/current-user` succeeds and keeps user signed in.

## 2. Home Feed, Search & Pagination
- [ ] Home feed loads video cards with thumbnail, duration, avatar, views, likes count, comments count.
- [ ] Sort pills (`Latest`, `Most Viewed`, `Oldest`, `Longest`, `Shortest`) trigger `GET /api/v1/videos` with valid `sortBy` and `sortType`.
- [ ] Header search (`?query=...`) filters videos; clearing search restores feed and resets to page 1.
- [ ] Pagination `Previous` / `Next` buttons navigate pages accurately (`hasPrevPage` / `hasNextPage`).

## 3. Video Player, Engagement & Comments
- [ ] Open `/watch/:videoId` → video plays; `POST /api/v1/videos/:videoId/view` fires **once**.
- [ ] Pause and resume playback → no duplicate `/view` request in Network tab.
- [ ] Click **Like** → `POST /api/v1/likes/toggle/video/:videoId`, `likesCount` increments immediately; click again → decrements.
- [ ] Refresh `/watch/:videoId` and navigate back to `/` → updated `views`, `likesCount`, and `commentsCount` match.
- [ ] Add a comment → appears at top (newest first) and increments `commentsCount`.
- [ ] Edit own comment → content updates, `commentsCount` stays unchanged.
- [ ] Delete own comment → removed from list, `commentsCount` decrements.
- [ ] Comment pagination `Next` is disabled on the final page (even when total comments is an exact multiple of 10).

## 4. Subscriptions, Playlists, History & Tweets
- [ ] Subscribe / Unsubscribe on a creator's video or `/channel/:username` → updates subscriber count and `/subscriptions`.
- [ ] Save video to a playlist (or create one inline) → visible in `/playlists` and `/playlists/:playlistId`; remove video works.
- [ ] `/liked-videos` lists liked videos; `/history` lists watched videos.
- [ ] `/tweets`: create, edit, delete, and like tweets; **From Subscriptions** tab loads followed creators' tweets.

## 5. Creator Upload, Dashboard & Channel Profile
- [ ] `/upload`: upload a valid video + thumbnail → progress bar reaches 100%, redirects to `/watch/:videoId`.
- [ ] `/dashboard`: KPI cards (`TotalViews`, `TotalSubscribers`, `TotalVideos`, `TotalLikes`) match; toggle Published/Private, edit title/thumbnail, delete video.
- [ ] `/channel/:username`: update avatar and cover image (own channel), switch between **Videos** and **Tweets** tabs.
- [ ] Sign out from header dropdown → `POST /api/v1/users/logout` clears cookies and redirects to `/login`.

## 6. Console & Network Health
- [ ] Zero uncaught React errors or unhandled promise rejections in Console.
- [ ] Zero unexpected `401`, `403`, `404`, or `500` responses in Network tab.
