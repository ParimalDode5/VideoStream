import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Tweet } from "../models/tweet.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.models.js";


const createTweet = asyncHandler( async( req,res) => {

    // take content of tweet from frontend
    // store the tweet in DB

    const { tweet } = req.body;

    if(!tweet?.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }

    const createdTweet = await Tweet.create(
        {
            content: tweet.trim(),
            owner: req.user._id
        }
    )

    if(!createdTweet) {
        throw new ApiError(500, "Failed to create tweet");
    }

    return res.status(201)
                .json(new ApiResponse(201, createdTweet, "Tweet is created successfully"));

})


const getUserTweets = asyncHandler ( async(req, res) => {

    // need userid - take it from url params
    // use aggregation pipeline - show user tweets

    const {userId} = req.params;

    const user = await User.findById(userId);

    if(!user) {
        throw new ApiError(409, "user not found");
    }

    const userTweets = await User.aggregate([
        {
            $match: {
                _id : new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $lookup: {
                from: "tweets",
                localField: "_id",
                foreignField: "owner",
                as: "tweets"
            }
        },
        // {
            // $addFields: {      // can't use addfields, unwind for multiple data. - You want the array because you're retrieving multiple tweets.
            //     tweets : {
            //         $first: "$tweets"
            //     }
            // }
        // },
        {
            $project: {
                tweets: 1,
            }
        }
    ])

    // if(!userTweets) {
    //     throw new ApiError(500, "Failed to get user tweets");
    // }

    return res.status(200)
                .json(new ApiResponse(200, userTweets, "User tweets fetched successfully"))
})


const updateTweet = asyncHandler( async (req, res) => {

    // take tweet id from params and updated tweet from frontend
    // check the tweet from tweet id
    // check the owner of tweet
    // update the db
    // send response

    const { tweetId } = req.params;
    const {new_content} = req.body;

    const tweet = await Tweet.findById(tweetId);

    if(!tweet) {
        throw new ApiError(404, "Tweet not found");
    }

    if(req.user._id.toString() !== tweet.owner.toString()) {
        throw new ApiError(403, "You are not authorized to update this tweet");
    }

    if(!new_content?.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }

    const updatedTweet = await Tweet.findByIdAndUpdate(
        tweetId,
        {
            $set: {
                content: new_content.trim()
            }
        },
        { new : true }
    )

    if(!updatedTweet) {
        throw new ApiError(500, "Failed to update tweet");
    }

    return res.status(200)
                .json(new ApiResponse(200, updatedTweet, "Tweet is updated successfully"));

})


const deleteTweet = asyncHandler( async (req, res) => {

    // take the tweet id from url params
    // check the tweet from tweet id
    // check the owner of tweet
    // delete the tweet from db
    // send response


    const { tweetId } = req.params;

    const tweet = await Tweet.findById(tweetId);

    if(!tweet) {
        throw new ApiError(404, "Tweet not found");
    }

    if(req.user._id.toString() !== tweet.owner.toString()) {
        throw new ApiError(403, "You are not authorized to delete this tweet");
    }

    const deletedTweet = await Tweet.findByIdAndDelete(tweetId);

    if(!deletedTweet) {
        throw new ApiError(500, "Failed to delete tweet");
    }

    // Like cleanup is remaining

    return res.status(200)
                .json(new ApiResponse(200, deletedTweet, "Tweet deleted Successfully"))
})


export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet,
}