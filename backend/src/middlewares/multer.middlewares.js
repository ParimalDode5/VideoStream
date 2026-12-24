import multer from "multer";
import fs from "fs";
import path from "path";
import { ApiError } from "../utils/ApiError.js";
import { safeUnlink } from "../utils/cloudinary.js";

const TEMP_DIR = "./public/temp";

const parseLimitMB = (envValue, defaultMB) => {
    const parsed = Number(envValue);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultMB;
};

export const MAX_IMAGE_SIZE_MB = parseLimitMB(process.env.MAX_IMAGE_SIZE_MB, 5);
export const MAX_VIDEO_SIZE_MB = parseLimitMB(process.env.MAX_VIDEO_SIZE_MB, 100);
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
export const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_VIDEO_MIME_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const IMAGE_FIELDS = new Set(["avatar", "coverImage", "thumbnail"]);
const VIDEO_FIELDS = new Set(["video"]);

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        fs.mkdirSync(TEMP_DIR, { recursive: true });
        cb(null, TEMP_DIR);
    },

    filename: function (req, file, cb) {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname || "").toLowerCase();
        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    },
});

const mediaFileFilter = (req, file, cb) => {
    if (IMAGE_FIELDS.has(file.fieldname)) {
        if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
            return cb(
                new ApiError(400, `Unsupported image format for ${file.fieldname}. Allowed: JPEG, PNG, WebP.`)
            );
        }
        return cb(null, true);
    }

    if (VIDEO_FIELDS.has(file.fieldname)) {
        if (!ALLOWED_VIDEO_MIME_TYPES.includes(file.mimetype)) {
            return cb(
                new ApiError(400, "Unsupported video format. Allowed: MP4, WebM, MOV.")
            );
        }
        return cb(null, true);
    }

    return cb(new ApiError(400, `Unexpected upload field: ${file.fieldname}`));
};

export const uploadImage = multer({
    storage,
    limits: {
        fileSize: MAX_IMAGE_SIZE_BYTES,
    },
    fileFilter: mediaFileFilter,
});

export const uploadMedia = multer({
    storage,
    limits: {
        fileSize: MAX_VIDEO_SIZE_BYTES,
    },
    fileFilter: mediaFileFilter,
});

// Keep backward-compatible default export alias
export const upload = uploadImage;

const readHeaderBytes = (filePath, length = 16) => {
    const fd = fs.openSync(filePath, "r");
    try {
        const buffer = Buffer.alloc(length);
        const bytesRead = fs.readSync(fd, buffer, 0, length, 0);
        return buffer.subarray(0, bytesRead);
    } finally {
        fs.closeSync(fd);
    }
};

const isValidImageSignature = (buf) => {
    if (buf.length < 12) return false;
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
    ) {
        return true;
    }
    // WebP: RIFF....WEBP
    if (
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return true;
    }
    return false;
};

const isValidVideoSignature = (buf) => {
    if (buf.length < 12) return false;
    // MP4 / MOV (ISO BMFF): "ftyp" at offset 4
    if (buf.subarray(4, 8).toString("ascii") === "ftyp") return true;
    // WebM (EBML): 1A 45 DF A3
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true;
    return false;
};

export const collectRequestFiles = (req) => {
    const files = [];
    if (req?.file) files.push(req.file);
    if (req?.files) {
        if (Array.isArray(req.files)) {
            files.push(...req.files);
        } else {
            for (const list of Object.values(req.files)) {
                if (Array.isArray(list)) files.push(...list);
            }
        }
    }
    return files;
};

export const cleanupRequestTempFiles = (req) => {
    for (const file of collectRequestFiles(req)) {
        safeUnlink(file?.path);
    }
};

/**
 * Post-Multer middleware to verify per-field size limits and binary file signatures.
 * Cleans up all temporary files on validation failure.
 */
export const validateUploadedFiles = (req, res, next) => {
    const files = collectRequestFiles(req);
    if (files.length === 0) return next();

    try {
        for (const file of files) {
            if (!file?.path || !fs.existsSync(file.path)) {
                throw new ApiError(400, "Uploaded file is missing or unreadable");
            }

            const isImage = IMAGE_FIELDS.has(file.fieldname);
            const isVideo = VIDEO_FIELDS.has(file.fieldname);

            if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
                throw new ApiError(
                    400,
                    `${file.fieldname} exceeds the maximum allowed size of ${MAX_IMAGE_SIZE_MB} MB`
                );
            }

            if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
                throw new ApiError(
                    400,
                    `Video exceeds the maximum allowed size of ${MAX_VIDEO_SIZE_MB} MB`
                );
            }

            const header = readHeaderBytes(file.path, 16);

            if (isImage && !isValidImageSignature(header)) {
                throw new ApiError(
                    400,
                    `Invalid ${file.fieldname} file content. Allowed formats: JPEG, PNG, WebP.`
                );
            }

            if (isVideo && !isValidVideoSignature(header)) {
                throw new ApiError(
                    400,
                    "Invalid video file content. Allowed formats: MP4, WebM, MOV."
                );
            }
        }

        return next();
    } catch (error) {
        cleanupRequestTempFiles(req);
        return next(error);
    }
};
