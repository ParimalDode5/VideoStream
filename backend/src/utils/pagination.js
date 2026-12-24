import { ApiError } from "./ApiError.js";

/**
 * Parse and validate `page` and `limit` query parameters.
 * Requires positive integers; caps `limit` at `maxLimit`.
 */
export function parsePaginationParams(
    query = {},
    { defaultPage = 1, defaultLimit = 10, maxLimit = 50 } = {}
) {
    let page = defaultPage;
    let limit = defaultLimit;

    if (query.page !== undefined && query.page !== "") {
        const parsedPage = Number(query.page);
        if (!Number.isInteger(parsedPage) || parsedPage < 1) {
            throw new ApiError(400, "Invalid page parameter. Must be a positive integer.");
        }
        page = parsedPage;
    }

    if (query.limit !== undefined && query.limit !== "") {
        const parsedLimit = Number(query.limit);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > maxLimit) {
            throw new ApiError(
                400,
                `Invalid limit parameter. Must be an integer between 1 and ${maxLimit}.`
            );
        }
        limit = parsedLimit;
    }

    return {
        page,
        limit,
        skip: (page - 1) * limit,
    };
}
