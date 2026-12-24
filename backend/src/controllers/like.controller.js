import mongoose from "mongoose";
import { Like } from "../models/like.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/video.models.js";
import { Comment } from "../models/comment.models.js";
import { Tweet } from "../models/tweet.models.js";


const toggleVideoLike = asyncHandler( async(req, res) => {

    // toggle like on video
    // take video id from url params
    // find LikedVideo from videoId
    // if LikedVideo then unlike it.
    // else Like it means store/create the data (videoId, owner)

    const { videoId } = req.params;

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    // wrong approach
    // const LikedVideo = await Like.findById(videoId);

    // correct approach
    const existingLike = await Like.findOne({
        video: videoId,
        likedBy: req.user._id
    })

    if(existingLike) {
        const unLiked = await Like.findByIdAndDelete(existingLike._id);

        if(!unLiked) {
            throw new ApiError(500, "Failed to unlike the video");
        }

        const likesCount = await Like.countDocuments({ video: videoId });

        return res.status(200)
                .json(new ApiResponse(200, {isLiked : false, likesCount}, "Video is Unliked successfully"))

    }
    else {
        const newLike = await Like.create(
            {
                video: videoId,
                likedBy: req.user._id,
            }
        )

        if(!newLike) {
            throw new ApiError(500, "Failed to like the video");
        }

        const likesCount = await Like.countDocuments({ video: videoId });

        return res.status(200)
                .json(new ApiResponse(200, {isLiked : true, likesCount}, "Video is liked successfully"))
    }

})

const toggleCommentLike = asyncHandler(async (req, res) => {

    // toggle like on comment

    const {commentId} = req.params;

    const comment = await Comment.findById(commentId);

    if(!comment) {
        throw new ApiError(404, "Comment not found");
    }

    const existingLike = await Like.findOne(
        {
            comment: commentId,
            likedBy: req.user._id,
        }
    )

    if(existingLike) {
        const unLiked = await Like.findByIdAndDelete(existingLike._id);

        if(!unLiked) {
            throw new ApiError(500, "Failed to unlike the comment");
        }

        return res.status(200)
                    .json(new ApiResponse(200, {isLiked: false}, "Comment Unliked successfully"));

    }
    else {
        const newLike = await Like.create(
            {
                comment: commentId,
                likedBy: req.user._id
            }
        )

        if(!newLike) {
            throw new ApiError(500, "Failed to like the comment");
        }

        return res.status(200)
                    .json(new ApiResponse(200, {isLiked: true} , "Comment Liked successfully"))

    }

})

const toggleTweetLike = asyncHandler(async (req, res) => {

    // toggle like on tweet

    const {tweetId} = req.params;
    const tweet = await Tweet.findById(tweetId);

    if(!tweet) {
        throw new ApiError(404, "Tweet not found");
    }

    const existingLike = await Like.findOne(
        {
            tweet: tweetId,
            likedBy: req.user._id
        }
    )

    if(existingLike) {
        const unLiked = await Like.findByIdAndDelete(existingLike._id);

        if(!unLiked) {
            throw new ApiError(500, "Failed to unlike the tweet");
        }

        return res.status(200)
                    .json(new ApiResponse(200, {isLiked: false}, "Tweet is unliked successfully"))

    }

    else {
        const newLike = await Like.create(
            {
                tweet: tweetId,
                likedBy: req.user._id
            }
        )

        if(!newLike) {
            throw new ApiError(500, "Failed to like the tweet");
        }

        return res.status(200)
                    .json(new ApiResponse(200, {isLiked: true}, "Tweet is liked successfully"))

    }
}
)

const getLikedVideos = asyncHandler(async (req, res) => {
    // get all liked videos

    const userLikedVideos = await Like.aggregate([

        {   // 1st pipeline -- match the user from likeby
            $match: {
                likedBy: req.user._id,
                video: {$exists: true} // otherwise likes on comments/tweets will also enter the pipeline.
            }
        },
        {   // 2nd pipeline -- join video collection for video details
            $lookup : {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "videosDetails"
            }
        },
        {   // addFields and unwind are almost same - but in unwind we only write { $unwind: "$owner" }
                    // $lookup → array comes out.
                    // Want object? → $unwind
                    // Want first element manually? → $addFields + $first
                    // Want only selected fields? → $project with 1 or 0.
            $addFields: {
                videosDetails: { $first: "$videosDetails" }
            }
        },
        {
            $project: {
                _id : 0,
                videosDetails: 1
            }
        }
    ])


    return res.status(200)
                .json(new ApiResponse(200, userLikedVideos, "user Liked videos are fetched Successfully"))

})


export {
    toggleVideoLike,
    toggleCommentLike,
    toggleTweetLike,
    getLikedVideos
}