import mongoose from "mongoose";
import { Comment } from "../models/comment.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/video.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { parsePaginationParams } from "../utils/pagination.js";


const addComment = asyncHandler( async(req, res) => {

    // take comment from frontend (req.body)
    // take video Id from url params
    // check videoid exists in video
    // then store the comment in DB

    const { videoId } = req.params;
    const { comment } = req.body;

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    if(!comment?.trim()) {
        throw new ApiError(400, "Comment is required");
    }

    const newComment = await Comment.create(
        {
            content : comment.trim(),
            video : videoId,
            owner : req.user._id
        }
    )

    if(!newComment) {
        throw new ApiError(500, "Failed to add comment");
    }

    return res.status(200)
                .json(new ApiResponse(200, newComment, "New comment added Successfully"))

})


const updateComment = asyncHandler( async( req, res) => {

    const { commentId } = req.params;
    const {newComment} = req.body;

    // no need of video here, comment id is enough to identify the document.
    // const { videoId } = req.params
    // const video = await Video.findById(videoId);

    // if(!video) {
    //     throw new ApiError(404, "Video not found");
    // }

    const comment = await Comment.findById(commentId);

    if(!comment) {
        throw new ApiError(404, "Comment not found");
    }

    if(req.user._id.toString() !== comment.owner.toString()) {
        throw new ApiError(403, "You are not authorized to update this comment");
    }

    if(!newComment?.trim()) {
        throw new ApiError(400, "Comment is required");
    }

    const updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        {
            $set: {
                content : newComment
            }
        },
        { new : true }
    )

    if(!updatedComment) {
        throw new ApiError(500, "Failed to update comment");
    }


    return res.status(200)
                .json(new ApiResponse(200, updatedComment, "Comment updated successfully"))

})


const deleteComment = asyncHandler( async(req, res) => {

    const { commentId } = req.params;
    // no need of video Id
    // const video = await Video.findById(videoId);

    // if(!video) {
    //     throw new ApiError(404, "Video not found");
    // }

    const comment = await Comment.findById(commentId);

    if(!comment) {
        throw new ApiError(404, "Comment not found");
    }

    // verify that the comment actually belongs to that video.
    // if(comment.video !== videoId){
    //     throw new ApiError(400, "Comment does not belong to this video");
    // }

    if(req.user._id.toString() !== comment.owner.toString()){
        throw new ApiError(403, "You are not authorized to delete this comment");
    }

    const delComment = await Comment.findByIdAndDelete(commentId);

    if(!delComment) {
        throw new ApiError(500, "Failed to delete comment");
    }

    return res.status(200)
                .json(new ApiResponse(200, delComment, "Comment deleted successfully"))

})


const getVideoComments = asyncHandler ( async (req, res) => {

    const { videoId } = req.params;

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    const { page: pageNumber, limit: limitNumber, skip } = parsePaginationParams(req.query, {
        defaultPage: 1,
        defaultLimit: 10,
        maxLimit: 50,
    });

    const [aggregated] = await Comment.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $facet: {
                totalCount: [{ $count: "total" }],
                comments: [
                    {
                        $sort: {
                            createdAt: -1,
                            _id: -1
                        }
                    },
                    { $skip: skip },
                    { $limit: limitNumber },
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            pipeline: [
                                {
                                    $project: {
                                        username: 1,
                                        fullName: 1,
                                        avatar: 1
                                    }
                                }
                            ],
                            as: "VideoCommentsOwner"
                        }
                    },
                    {
                        $unwind: "$VideoCommentsOwner"
                    },
                    {
                        $project: {
                            _id: "$video",
                            VideoComments: {
                                _id: "$_id",
                                content: "$content",
                                video: "$video",
                                owner: "$owner",
                                createdAt: "$createdAt",
                                updatedAt: "$updatedAt"
                            },
                            VideoCommentsOwner: 1
                        }
                    }
                ]
            }
        }
    ]);

    const comments = aggregated?.comments || [];
    const totalRecords = aggregated?.totalCount?.[0]?.total || 0;
    const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / limitNumber);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                comments,
                pagination: {
                    page: pageNumber,
                    limit: limitNumber,
                    totalRecords,
                    totalPages,
                    hasNextPage: pageNumber < totalPages,
                    hasPrevPage: pageNumber > 1,
                },
            },
            "Video comments are fetched successfully"
        )
    );

})


export {
    addComment,
    updateComment,
    deleteComment,
    getVideoComments,
}