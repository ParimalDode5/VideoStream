import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.models.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";


const getChannelStats = asyncHandler( async(req, res) => {

    // Get the channel stats like - total video views, total subscribers, total videos, total likes etc.

    // take channel Id from the url params
    // check the chanel exists
    // find total video uploaded in channel
    // find total video views, likes , subscribers

    // const { channelId} = req.params
    // we removed this because we want our own dashboard not other so directly user fetched
    const channelId = req.user._id;

    const channel = await User.findById(channelId);

    if(!channel) {
        throw new ApiError(404, "Channel not found");
    }

    const channelStats = await User.aggregate([

        {
            $match: {
                _id: new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "_id",
                foreignField: "owner",
                as: "TotalVideos"
            }
        },
        // {  No need of this we can take the views from TotalVideos also
        //     $lookup: {
        //         from: "videos",
        //         localField: "_id",
        //         foreignField: "owner",
        //         as: "TotalViews"
        //     }
        // },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "TotalSubscribers"
            }
        },
        // { unnecessary for channel stats.. no need to show in stats
        //     $lookup: {
        //         from: "subscriptions",
        //         localField: "_id",
        //         foreignField: "subscriber",
        //         as: "TotalSubscribedChannels"
        //     }
        // },


        {   // total videos likes
            $lookup: {
                from: "videos",
                localField: "_id",
                foreignField: "owner",
                as: "videoWithLikeCounts",

                pipeline: [
                    {
                        $lookup: {
                            from: "likes",
                            localField: "_id",
                            foreignField: "video",
                            as: "likes"
                        }
                    },
                    {
                        $addFields: {
                            totalLikes: {
                                $size: "$likes"
                            }
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                TotalVideos: {
                    $size: "$TotalVideos"
                },
                TotalViews: {
                    $sum: "$TotalVideos.views"
                },
                TotalSubscribers: {
                    $size: "$TotalSubscribers"
                },
                // TotalSubscribedChannels: {
                //     $size: "$TotalSubscribedChannels"
                // },

                TotalLikes: {
                    $sum: "$videoWithLikeCounts.totalLikes"
                }
            }
        },
        {
            $project: {
                TotalVideos: 1,
                TotalViews: 1,
                TotalSubscribers: 1,
                // TotalSubscribedChannels: 1,
                TotalLikes: 1
            }
        }
    ])


    // This is technically okay, but because you've already checked that the channel exists,
    // an empty aggregation result would be unusual.
    // if(channelStats.length === 0) {
    //     throw new ApiError(500, "Failed to get channel stats");
    // }

    return res.status(200)
                .json(new ApiResponse(200, channelStats, "Channel Stats fetched successfully"));

})


const getChannelVideos = asyncHandler( async(req, res) => {

    // Get all the videos uploaded by the channel

    // take the channelId from url params
    // check the channel exists
    // find all the videos uploaded by the channel
    // send response

    // const { channelId } = req.params;

    const channelId = req.user._id;

    const channel = await User.findById(channelId);

    if(!channel) {
        throw new ApiError(404, "Channel not found");
    }

    const channelVideos = await User.aggregate([

        {
            $match: {
                _id: new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "_id",
                foreignField: "owner",
                as: "videos"
            }
        },
        {
            $project: {
                videos: 1
            }
        }
    ])

    // if(!channelVideos) {
    //     throw new ApiError(500, "Failed to get channel videos");
    // }

    return res.status(200)
                .json(new ApiResponse(200, channelVideos[0], "Channel All videos fetched successfully"));

})



export {
    getChannelStats,
    getChannelVideos
}