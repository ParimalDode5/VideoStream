import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import multer from "multer"
import { ApiError } from "./utils/ApiError.js"
import { ApiResponse } from "./utils/ApiResponse.js"
import { cleanupRequestTempFiles } from "./middlewares/multer.middlewares.js"

const app = express();

const rawOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin && origin !== "*");

if (process.env.CORS_ORIGIN === "*") {
    console.warn("CORS_ORIGIN='*' cannot be used with credentials: true; falling back to explicit origins.");
}

const allowedOrigins = rawOrigins.length > 0 ? rawOrigins : ["http://localhost:5173"];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new ApiError(403, "Not allowed by CORS"));
    },
    credentials: true
}))

app.use(express.json({limit: "16kb"}))
app.use(express.urlencoded({extended: true, limit:"16kb"}))
app.use(express.static("public"))
app.use(cookieParser())


// routes imports
import userRouter from './routes/user.routes.js'
import videoRouter from './routes/video.routes.js'
import healthRouter from './routes/healthcheck.routes.js'
import commentRouter from './routes/comment.routes.js';
import dashboardRouter from './routes/dashboard.routes.js';
import likeRouter from './routes/like.routes.js';
import playlistRouter from './routes/playlist.routes.js';
import subscriptionRouter from './routes/subscription.routes.js';
import tweetRouter from './routes/tweet.routes.js';

// routes declaration
// app.use("/users", userRouter)
app.use("/api/v1/users", userRouter);

app.use("/api/v1/videos", videoRouter);

app.use("/api/v1/comments", commentRouter);

app.use("/api/v1/dashboard", dashboardRouter);

app.use("/api/v1/likes", likeRouter);

app.use("/api/v1/playlists", playlistRouter);

app.use("/api/v1/subscriptions", subscriptionRouter);

app.use("/api/v1/tweets", tweetRouter);

app.use("/api/v1/health-check", healthRouter);

// Centralized error-handling middleware (must be registered after all routes)
app.use((err, req, res, next) => {
    cleanupRequestTempFiles(req);

    const isProduction = process.env.NODE_ENV === "production";

    let statusCode = err instanceof ApiError ? err.statusCode : err?.statusCode || 500;
    let message = err instanceof ApiError ? err.message : err?.message || "Internal server error";

    if (err instanceof multer.MulterError) {
        statusCode = 400;
        switch (err.code) {
            case "LIMIT_FILE_SIZE":
                message = "Uploaded file exceeds the allowed size limit";
                break;
            case "LIMIT_FILE_COUNT":
                message = "Too many files uploaded";
                break;
            case "LIMIT_UNEXPECTED_FILE":
                message = "Unexpected upload field";
                break;
            default:
                message = err.message || "File upload error";
                break;
        }
    } else if (!(err instanceof ApiError)) {
        if (err?.name === "CastError") {
            statusCode = 400;
            message = "Invalid resource identifier";
        } else if (err?.code === 11000) {
            statusCode = 409;
            message = "Resource already exists";
        } else if (isProduction && statusCode >= 500) {
            message = "Internal server error";
        }
    }

    if (!isProduction) {
        console.error(`[Error ${statusCode}] ${req.method} ${req.originalUrl}:`, err);
    }

    return res.status(statusCode).json(new ApiResponse(statusCode, null, message));
});

export {app}