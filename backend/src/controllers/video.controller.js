import mongoose from "mongoose";
import {Video} from "../models/video.models.js";
import {User} from "../models/user.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { removeFileFromCloudinary, safeUnlink, uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { parsePaginationParams } from "../utils/pagination.js";
import { isStrictObjectId } from "../middlewares/validation.middleware.js";

const ALLOWED_VIDEO_SORT_FIELDS = new Set(["createdAt", "views", "duration", "title"]);
const ALLOWED_SORT_DIRECTIONS = new Set(["asc", "desc"]);


const publishVideo = asyncHandler( async(req, res) => {

    // take title, description from frontend
    // check validation - empty
    // upload video, thumbnail on cloudinary
    // create DB of video
    // send response

    const { title, description} = req.body;

    if( [title, description].some((field) => field?.trim() === ""))
    {
        throw new ApiError(400, "All fields are required");
    }

    const videoLocalPath = req.files?.video?.[0]?.path;
    let thumbnailLocalPath;

    if(req.files && Array.isArray(req.files.thumbnail) && req.files.thumbnail.length > 0) {
        thumbnailLocalPath = req.files.thumbnail[0].path;
    }

    if(!videoLocalPath) {
        safeUnlink(thumbnailLocalPath);
        throw new ApiError(400, "video is required")
    }

    if(!thumbnailLocalPath) {
        safeUnlink(videoLocalPath);
        throw new ApiError(400, "thumbnail is required")
    }

    const video = await uploadOnCloudinary(videoLocalPath);

    if(!video?.secure_url && !video?.url) {
        safeUnlink(thumbnailLocalPath);
        throw new ApiError(500, "Video failed to upload on cloudinary")
    }

    const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

    if(!thumbnail?.secure_url && !thumbnail?.url) {
        await removeFileFromCloudinary(video.public_id, "video");
        throw new ApiError(500, "thumbnail failed to upload on cloudinary")
    }

    let createdVideo;
    try {
        createdVideo = await Video.create(
            {
                videoFile: video.secure_url || video.url,
                videoPublicId: video.public_id,
                thumbnail: thumbnail.secure_url || thumbnail.url,
                thumbnailPublicId: thumbnail.public_id,
                title,
                description,
                duration: video.duration,
                owner : req.user._id
            }
        )
    } catch (error) {
        await Promise.all([
            removeFileFromCloudinary(video.public_id, "video"),
            removeFileFromCloudinary(thumbnail.public_id, "image"),
        ]);
        throw error;
    }

    if(!createdVideo) {
        await Promise.all([
            removeFileFromCloudinary(video.public_id, "video"),
            removeFileFromCloudinary(thumbnail.public_id, "image"),
        ]);
        throw new ApiError(500, "Video failed to create in DB")
    }

    return res.status(200)
                .json(new ApiResponse(200, createdVideo, "Video details and video is uploaded successfully"))

})


const getVideoById = asyncHandler( async(req, res) => {

    const { videoId } = req.params;

    if(!videoId || !mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Valid videoId is required")
    }

    const videos = await Video.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "video",
                as: "likes"
            }
        },
        {
            $lookup: {
                from: "comments",
                localField: "_id",
                foreignField: "video",
                as: "comments"
            }
        },
        {
            $addFields: {
                likesCount: { $size: "$likes" },
                commentsCount: { $size: "$comments" },
                isLiked: {
                    $cond: {
                        if: { $in: [req.user?._id, "$likes.likedBy"] },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                likes: 0,
                comments: 0
            }
        }
    ]);

    if(!videos?.length) {
        throw new ApiError(404, "Video not found")
    }

    return res.status(200)
                .json(new ApiResponse(200, videos[0], "Video data is fetched sucessfully"));
})


const updateVideo = asyncHandler( async(req, res) => {

    // update video details like title, description, thumbnail

    const {videoId} = req.params;
    const {title, description} = req.body;

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    // wrong
    // if(req.user._id !== video.owner) {
    //     throw new ApiError(403, "You are not authorized to update this video")
    // }

    // req.user._id is an ObjectId. ObjectId("68b7d4...") and video.owner is also an ObjectId. ObjectId("68b7d4...")
    // Even though they contain the same value, they are two different JavaScript objects.

    //     It's similar to this:

    // const a = { id: 1 };
    // const b = { id: 1 };

    // console.log(a === b);

    // Output:
    // false

    if(req.user._id.toString() !== video.owner.toString()) {
        throw new ApiError(403, "You are not authorized to update this video")
    }

    const oldThumbnailPublicId = video.thumbnailPublicId;

    let thumbnailLocalPath;

    if(req.files && Array.isArray(req.files.thumbnail) && req.files.thumbnail.length > 0) {
        thumbnailLocalPath = req.files.thumbnail[0].path;
    }

    // const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

    // if(!thumbnail) {
    //     throw new ApiError(500, "thumbnail failed to upload on cloudinary")
    // }

    let thumbnail = null;

    if(thumbnailLocalPath) {
        thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

        if(!thumbnail?.secure_url && !thumbnail?.url) {
            throw new ApiError(500, "Thumbnail failed to upload")
        }
    }

    const updateFields = {};

    if(title?.trim()) {
        updateFields.title = title.trim();
    }
    if(description?.trim()) {
        updateFields.description = description.trim();
    }
    if(thumbnail) {
        updateFields.thumbnail = thumbnail.secure_url || thumbnail.url;
        updateFields.thumbnailPublicId = thumbnail.public_id;
    }

    if(Object.keys(updateFields).length === 0) {
        throw new ApiError(400, "Atleast one field is required to update")
    }

    const updatedDetails = await Video.findByIdAndUpdate(
        videoId,
        {
            $set : updateFields
        },
        { new: true }
    )

    if(!updatedDetails) {
        if(thumbnail?.public_id) {
            await removeFileFromCloudinary(thumbnail.public_id, "image");
        }
        throw new ApiError(404, "Video not found")
    }

    if(thumbnail && oldThumbnailPublicId) {
        const removeThumbnail = await removeFileFromCloudinary(oldThumbnailPublicId, "image");

        if(!removeThumbnail) {
            console.error(`Failed to remove old thumbnail from Cloudinary (public_id=${oldThumbnailPublicId})`);
        }
    }

    return res.status(200)
                .json(new ApiResponse(200, updatedDetails, "Video is updated successfully"))

})


const deleteVideo = asyncHandler(async (req, res) => {

    // take the id from url params
    // check owner is only deleting the video or not
    // remove video and thumbnail from cloudinary
    // remove video details from DB
    // send response

    const { videoId } = req.params;
    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    if(req.user._id.toString() !== video.owner.toString()) {
        throw new ApiError(403, "You are not authorized to delete this video")
    }

    const removedVideo = await Video.findByIdAndDelete(videoId);

    if(!removedVideo) {
        throw new ApiError(500, "Video failed to delete from DB")
    }

    const [removeVideo, removeThumbnail] = await Promise.all([
        removeFileFromCloudinary(video.videoPublicId, "video"),
        removeFileFromCloudinary(video.thumbnailPublicId, "image"),
    ]);

    if(!removeVideo && video.videoPublicId) {
        console.error(
            `Cloudinary cleanup pending for deleted video=${videoId}: videoPublicId=${video.videoPublicId} (resource_type=video)`
        );
    }
    if(!removeThumbnail && video.thumbnailPublicId) {
        console.error(
            `Cloudinary cleanup pending for deleted video=${videoId}: thumbnailPublicId=${video.thumbnailPublicId} (resource_type=image)`
        );
    }

    return res.status(200)
                .json(new ApiResponse(200, removedVideo, "Video is deleted successfully"));

})


const getAllVideos = asyncHandler(async (req, res) => {

    const { query, sortBy, sortType, userId } = req.query;
    const { page, limit, skip } = parsePaginationParams(req.query, {
        defaultPage: 1,
        defaultLimit: 10,
        maxLimit: 50,
    });

    const normalizedSortBy = typeof sortBy === "string" && sortBy.trim() ? sortBy.trim() : "createdAt";
    if (!ALLOWED_VIDEO_SORT_FIELDS.has(normalizedSortBy)) {
        throw new ApiError(
            400,
            "Invalid sortBy field. Allowed: createdAt, views, duration, title."
        );
    }

    const normalizedSortType =
        typeof sortType === "string" && sortType.trim() ? sortType.trim().toLowerCase() : "desc";
    if (!ALLOWED_SORT_DIRECTIONS.has(normalizedSortType)) {
        throw new ApiError(400, "Invalid sortType. Allowed: asc, desc.");
    }
    const sortDirection = normalizedSortType === "asc" ? 1 : -1;

    const match = {
        isPublished: true,
    };

    if (userId !== undefined && userId !== "") {
        if (!isStrictObjectId(userId)) {
            throw new ApiError(400, "Invalid userId");
        }
        match.owner = new mongoose.Types.ObjectId(userId);
    }

    const trimmedQuery = typeof query === "string" ? query.trim() : "";
    if (trimmedQuery.length > 0) {
        const escapedQuery = trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        match.$or = [
            {
                title: {
                    $regex: escapedQuery,
                    $options: "i",
                },
            },
            {
                description: {
                    $regex: escapedQuery,
                    $options: "i",
                },
            },
        ];
    }

    const [aggregated] = await Video.aggregate([
        {
            $match: match,
        },
        {
            $facet: {
                totalCount: [{ $count: "total" }],
                videos: [
                    {
                        $sort: {
                            [normalizedSortBy]: sortDirection,
                            _id: sortDirection,
                        },
                    },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        _id: 1,
                                        username: 1,
                                        fullName: 1,
                                        avatar: 1,
                                    },
                                },
                            ],
                        },
                    },
                    {
                        $lookup: {
                            from: "likes",
                            localField: "_id",
                            foreignField: "video",
                            as: "likes",
                        },
                    },
                    {
                        $lookup: {
                            from: "comments",
                            localField: "_id",
                            foreignField: "video",
                            as: "comments",
                        },
                    },
                    {
                        $addFields: {
                            likesCount: { $size: "$likes" },
                            commentsCount: { $size: "$comments" },
                        },
                    },
                    {
                        $project: {
                            title: 1,
                            description: 1,
                            views: 1,
                            duration: 1,
                            owner: 1,
                            thumbnail: 1,
                            createdAt: 1,
                            likesCount: 1,
                            commentsCount: 1,
                        },
                    },
                ],
            },
        },
    ]);

    const videos = aggregated?.videos || [];
    const totalRecords = aggregated?.totalCount?.[0]?.total || 0;
    const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / limit);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                videos,
                pagination: {
                    page,
                    limit,
                    totalRecords,
                    totalPages,
                    hasNextPage: page < totalPages,
                    hasPrevPage: page > 1,
                },
            },
            "Videos are fetched successfully"
        )
    );
})


const togglePublishStatus = asyncHandler(async (req, res) => {
            //     Flow
            // Get videoId
            //     ↓
            // Check video exists
            //     ↓
            // Check current user is owner
            //     ↓
            // Read current isPublished
            //     ↓
            // Toggle it
            //     ↓
            // Save in DB
            //     ↓
            // Return updated video

    const { videoId } = req.params;
    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    if(req.user._id.toString() !== video.owner.toString()) {
        throw new ApiError(403, "You are not authorized to toggle publish this video")
    }

    const updatedVideo = await Video.findByIdAndUpdate(
        videoId,
        {
            $set : {
                isPublished : !video.isPublished,
            }
        },
        { new: true }
    )

    return res.status(200)
                .json(new ApiResponse(200, updatedVideo, "Publish status updated successfully"))

})


const registerVideoView = asyncHandler(async (req, res) => {

    const { videoId } = req.params;

    if(!videoId || !mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Valid videoId is required")
    }

    const updatedVideo = await Video.findByIdAndUpdate(
        videoId,
        {
            $inc: { views: 1 }
        },
        { new: true }
    ).select("views");

    if(!updatedVideo) {
        throw new ApiError(404, "Video not found")
    }

    if(req.user?._id) {
        await User.findByIdAndUpdate(
            req.user._id,
            {
                $addToSet: {
                    watchHistory: updatedVideo._id
                }
            }
        );
    }

    return res.status(200)
                .json(new ApiResponse(200, { views: updatedVideo.views }, "Video view registered successfully"))

})


export {
    publishVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    getAllVideos,
    togglePublishStatus,
    registerVideoView
};