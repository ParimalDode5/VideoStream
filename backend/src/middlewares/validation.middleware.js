import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

const OBJECT_ID_HEX_REGEX = /^[0-9a-fA-F]{24}$/;

export function isStrictObjectId(value) {
    return (
        typeof value === "string" &&
        OBJECT_ID_HEX_REGEX.test(value) &&
        mongoose.isValidObjectId(value)
    );
}

/**
 * Express middleware to validate one or more route params as strict 24-char MongoDB ObjectIds.
 * Returns 400 on malformed IDs while preserving 404 for valid-but-nonexistent documents.
 */
export function validateObjectId(...paramNames) {
    return (req, res, next) => {
        for (const paramName of paramNames) {
            const value = req.params?.[paramName];
            if (!isStrictObjectId(value)) {
                return next(new ApiError(400, `Invalid ${paramName}`));
            }
        }
        return next();
    };
}
