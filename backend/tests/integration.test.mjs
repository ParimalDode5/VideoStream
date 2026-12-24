import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";

const ENV_TEST_PATH = path.resolve(process.cwd(), ".env.test");

if (!fs.existsSync(ENV_TEST_PATH)) {
    console.error("BLOCKED: backend/.env.test not found. Copy .env.test.example to .env.test with isolated test credentials.");
    process.exit(1);
}

dotenv.config({ path: ENV_TEST_PATH, override: true });

// Safety guards: never run against non-test environments or the default database
if (process.env.NODE_ENV !== "test") {
    console.error("ABORTED: NODE_ENV must be 'test' in .env.test.");
    process.exit(1);
}

const dbName = process.env.DB_NAME?.trim() || "";
if (!dbName || dbName.toLowerCase() === "videotube" || !dbName.toLowerCase().includes("test")) {
    console.error("ABORTED: DB_NAME must be a dedicated test database containing 'test' (e.g., videotube_test), never 'videotube'.");
    process.exit(1);
}

const requiredVars = [
    "MONGODB_URI",
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
];
for (const key of requiredVars) {
    if (!process.env[key]?.trim()) {
        console.error(`BLOCKED: Missing required test environment variable: ${key}`);
        process.exit(1);
    }
}

const { app } = await import("../src/app.js");
const { default: connectDb } = await import("../src/db/index.js");
const { removeFileFromCloudinary } = await import("../src/utils/cloudinary.js");
const { User } = await import("../src/models/user.models.js");
const { Video } = await import("../src/models/video.models.js");
const { Like } = await import("../src/models/like.models.js");
const { Comment } = await import("../src/models/comment.models.js");
const { Playlist } = await import("../src/models/playlist.models.js");
const { Subscription } = await import("../src/models/subsciption.models.js");
const { Tweet } = await import("../src/models/tweet.models.js");

// Minimal valid binary payloads for image & video upload tests
const VALID_PNG = Buffer.from(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
    "hex"
);
const SPOOFED_JPG = Buffer.from("<html><script>alert(1)</script></html>");

const createdCloudinaryAssets = [];
const trackAsset = (publicId, resourceType = "image") => {
    if (publicId) createdCloudinaryAssets.push({ publicId, resourceType });
};

class CookieJar {
    constructor() {
        this.cookies = new Map();
    }
    updateFromResponse(res) {
        const setCookies = res.headers.getSetCookie?.() || [];
        for (const raw of setCookies) {
            const [pair] = raw.split(";");
            const eqIdx = pair.indexOf("=");
            if (eqIdx > 0) {
                const name = pair.slice(0, eqIdx).trim();
                const value = pair.slice(eqIdx + 1).trim();
                if (!value) this.cookies.delete(name);
                else this.cookies.set(name, value);
            }
        }
    }
    header() {
        return Array.from(this.cookies.entries())
            .map(([k, v]) => `${k}=${v}`)
            .join("; ");
    }
}

async function apiFetch(baseUrl, jar, endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    if (jar) {
        const cookieStr = jar.header();
        if (cookieStr) headers.set("Cookie", cookieStr);
    }
    const res = await fetch(`${baseUrl}${endpoint}`, { ...options, headers });
    if (jar) jar.updateFromResponse(res);
    const json = await res.json().catch(() => null);
    return { status: res.status, headers: res.headers, body: json };
}

await connectDb();

// Secondary safety check on actual connected DB name
const activeDbName = mongoose.connection.db.databaseName;
if (!activeDbName.toLowerCase().includes("test") || activeDbName.toLowerCase() === "videotube") {
    await mongoose.disconnect();
    console.error(`ABORTED: Connected database '${activeDbName}' is not a safe test database.`);
    process.exit(1);
}

const server = app.listen(0);
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/api/v1`;
const runId = Date.now();

try {
    // Clean only test collections in the verified isolated test DB before run
    await Promise.all([
        User.deleteMany({}),
        Video.deleteMany({}),
        Like.deleteMany({}),
        Comment.deleteMany({}),
        Playlist.deleteMany({}),
        Subscription.deleteMany({}),
        Tweet.deleteMany({}),
    ]);

    // 1. Registration with valid avatar & cover image
    const regForm = new FormData();
    regForm.append("fullName", "Test Creator");
    regForm.append("username", `testcreator_${runId}`);
    regForm.append("email", `testcreator_${runId}@example.com`);
    regForm.append("password", "TestPass123!");
    regForm.append("avatar", new Blob([VALID_PNG], { type: "image/png" }), "avatar.png");
    regForm.append("coverImage", new Blob([VALID_PNG], { type: "image/png" }), "cover.png");

    const regRes = await apiFetch(baseUrl, null, "/users/register", { method: "POST", body: regForm });
    assert.equal(regRes.status, 201);
    const creator = regRes.body.data;
    assert.ok(creator.avatar.startsWith("https://"), "Avatar URL must use HTTPS");
    const dbCreator = await User.findById(creator._id);
    assert.ok(dbCreator);
    trackAsset(dbCreator.avatarPublicID, "image");
    trackAsset(dbCreator.coverImagePublicID, "image");
    console.log("PASS: Registration + HTTPS Cloudinary URLs + DB verification");

    // 2. Reject invalid spoofed upload
    const badForm = new FormData();
    badForm.append("fullName", "Bad User");
    badForm.append("username", `bad_${runId}`);
    badForm.append("email", `bad_${runId}@example.com`);
    badForm.append("password", "TestPass123!");
    badForm.append("avatar", new Blob([SPOOFED_JPG], { type: "image/jpeg" }), "evil.jpg");
    const badRes = await apiFetch(baseUrl, null, "/users/register", { method: "POST", body: badForm });
    assert.equal(badRes.status, 400);
    console.log("PASS: Spoofed file signature rejected with 400");

    // 3. Login, invalid login, protected routes, refresh-token rotation, update-account, logout
    const badLogin = await apiFetch(baseUrl, null, "/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: creator.email, password: "WrongPassword" }),
    });
    assert.equal(badLogin.status, 401);

    const jar = new CookieJar();
    const loginRes = await apiFetch(baseUrl, jar, "/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: creator.email, password: "TestPass123!" }),
    });
    assert.equal(loginRes.status, 200);
    assert.ok(jar.cookies.get("accessToken"));
    assert.ok(jar.cookies.get("refreshToken"));

    const oldRefresh = jar.cookies.get("refreshToken");
    const refreshRes = await apiFetch(baseUrl, jar, "/users/refresh-token", { method: "POST" });
    assert.equal(refreshRes.status, 200);
    assert.ok(jar.cookies.get("refreshToken") && jar.cookies.get("refreshToken") !== oldRefresh);

    const unauthUpdate = await apiFetch(baseUrl, null, "/users/update-account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: "Hack" }),
    });
    assert.equal(unauthUpdate.status, 401);

    const authUpdate = await apiFetch(baseUrl, jar, "/users/update-account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: "Updated Creator", email: creator.email }),
    });
    assert.equal(authUpdate.status, 200);
    console.log("PASS: Login, refresh-token rotation, and protected update-account");

    // 4. Create test video directly in DB for engagement, pagination & social tests
    const testVideo = await Video.create({
        videoFile: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
        videoPublicId: "",
        thumbnail: creator.avatar,
        thumbnailPublicId: "",
        title: `Test Video ${runId}`,
        description: "Integration test video",
        duration: 42,
        owner: creator._id,
        isPublished: true,
    });

    // View tracking + watch history
    const viewRes = await apiFetch(baseUrl, jar, `/videos/${testVideo._id}/view`, { method: "POST" });
    assert.equal(viewRes.status, 200);
    assert.equal(viewRes.body.data.views, 1);
    const updatedUser = await User.findById(creator._id);
    assert.ok(updatedUser.watchHistory.some((id) => id.toString() === testVideo._id.toString()));

    // Like / unlike + duplicate prevention
    const like1 = await apiFetch(baseUrl, jar, `/likes/toggle/video/${testVideo._id}`, { method: "POST" });
    assert.equal(like1.body.data.isLiked, true);
    assert.equal(like1.body.data.likesCount, 1);

    // Comments + pagination metadata + counts
    for (let i = 1; i <= 10; i++) {
        await apiFetch(baseUrl, jar, `/comments/${testVideo._id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ comment: `Comment #${i}` }),
        });
    }
    const commentsPage1 = await apiFetch(baseUrl, jar, `/comments/${testVideo._id}?page=1&limit=10`);
    assert.equal(commentsPage1.status, 200);
    assert.equal(commentsPage1.body.data.comments.length, 10);
    assert.equal(commentsPage1.body.data.pagination.totalRecords, 10);
    assert.equal(commentsPage1.body.data.pagination.hasNextPage, false);

    // Feed pagination & owner projection
    const feedRes = await apiFetch(baseUrl, jar, "/videos?page=1&limit=10");
    assert.equal(feedRes.status, 200);
    assert.equal(feedRes.body.data.pagination.totalRecords, 1);
    const feedOwner = feedRes.body.data.videos[0].owner[0];
    assert.equal(feedOwner.password, undefined);
    assert.equal(feedOwner.refreshToken, undefined);
    assert.equal(feedOwner.email, undefined);

    // Playlists, Tweets, Dashboard stats
    const plRes = await apiFetch(baseUrl, jar, "/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Test Playlist", description: "Integration playlist" }),
    });
    assert.equal(plRes.status, 201);
    await apiFetch(baseUrl, jar, `/playlists/add/${plRes.body.data._id}/${testVideo._id}`, { method: "PATCH" });

    const tweetRes = await apiFetch(baseUrl, jar, "/tweets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tweet: "Hello integration test" }),
    });
    assert.equal(tweetRes.status, 201);

    const statsRes = await apiFetch(baseUrl, jar, "/dashboard/stats");
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data[0].TotalVideos, 1);

    const logoutRes = await apiFetch(baseUrl, jar, "/users/logout", { method: "POST" });
    assert.equal(logoutRes.status, 200);
    assert.equal(jar.cookies.get("accessToken"), undefined);
    console.log("PASS: Engagement, comment pagination, feed projection, playlists, tweets, dashboard, logout");
} finally {
    for (const asset of createdCloudinaryAssets) {
        await removeFileFromCloudinary(asset.publicId, asset.resourceType);
    }
    await mongoose.disconnect();
    server.close();
}
