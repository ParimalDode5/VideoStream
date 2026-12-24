import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Subscription } from "../models/subsciption.models.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.models.js";
import { ApiError } from "../utils/ApiError.js";


const toggleSubscription = asyncHandler( async(req, res) => {

    // take channel id from url params
    // check the channel exits
    // toggle subscription
    // send the response

    const { channelId } = req.params;

    const channel = await User.findById(channelId);

    if(!channel) {
        throw new ApiError(404, "Channel not found");
    }

    const Subscribed = await Subscription.findOne(
        {
            channel: channelId,
            subscriber: req.user._id
        }
    )

    if(Subscribed) {
        const UnSubscribed = await Subscription.findByIdAndDelete(Subscribed._id);

        if(!UnSubscribed) {
            throw new ApiError(500, "Failed to unsubscribe");
        }

        return res.status(200)
                    .json(new ApiResponse(200, UnSubscribed, "Channel Unsubscribed Successfully"));

    }

    else {
        const newSubscriber = await Subscription.create(
            {
                channel: channelId,
                subscriber: req.user._id
            }
        );

        if(!newSubscriber) {
            throw new ApiError(500, "Failed to subscribe the channel");
        }

        return res.status(200)
                    .json(new ApiResponse(200, newSubscriber, "User Subscribed to channel successfully"))

    }
})


const getUserChannelSubscribers = asyncHandler( async(req, res) => {

    // controller to return subscriber list of a channel

    // steps
    // take channelId from url params
    // check the channel exists
    // find all the subscribers of this channel
    // then from all subscribers id get their Details through nested pipeline
    // return response

    const { channelId } = req.params;

    const channel = await User.findById(channelId);

    if(!channel){
        throw new ApiError(404, "Channel not found");
    }

            // Channel User
            // ↓
            // $lookup subscriptions where channel = channelId
            // ↓
            // for each subscription
            // ↓
            // $lookup User using subscriber ID
            // ↓
            // get subscriber details

    const channelSubscribers = await User.aggregate([

        {
            $match : {
                _id: new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers",


                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "subscriber",
                            foreignField: "_id",
                            as: "subscriberDetails",

                            pipeline: [
                                {
                                    $project: {
                                        fullName: 1,
                                        username: 1,
                                        avatar: 1,
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            subscriberDetails: {
                                $first : "$subscriberDetails"
                            }
                        }
                    },
                ]
            }
        },
        {    // this project is very imp because channel password and refresh token were visible.
            $project: {
                // _id: 1,
                // fullName: 1,
                // username: 1,
                // avatar: 1,   // so instead of getting channel details also, we only showed Subcriber details
                subscribers: 1
            }
        }
    ])

    // if(!channelSubscribers) {
    //     throw new ApiError(500, "Failed to get channel subscribers");
    // }
    // no need of this because aggregation pipeline will give can empty array & if zero subcriber then it should not show error

    return res.status(200)
                .json(new ApiResponse(200, channelSubscribers, "Channel Subscriber fetched successfully"));

})


const getSubscribedChannels = asyncHandler( async(req, res) => {

    // controller to return channel list to which user has subscribed

    // steps
    // take SubscriberId from url params
    // check the Subscriber exists
    // find all the subscribed channels by this subscriber
    // use nested pipeline to find details about subscribed channels
    // return response

    const { subscriberId } = req.params;

    const subscriber = await User.findById(subscriberId);

    if(!subscriber) {
        throw new ApiError(404, "subscriber not found");
    }

    const channelSubscribed = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(subscriberId)
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedToChannel",


                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "channel",
                            foreignField: "_id",
                            as: "channelDetails",

                            pipeline: [
                                {
                                    $project: {
                                        fullName: 1,
                                        username: 1,
                                        avatar: 1,
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            channelDetails: {
                                $first: "$channelDetails"
                            }
                        }
                    }
                ]
            }
        },
        {
            $project: {
                // fullName: 1,
                // username: 1,

                subscribedToChannel: 1
            }
        }
    ])

    // if(!channelSubscribed) {
    //     // throw new ApiError(500, "Failed to get subscribed channels");
    //     // no need to show error if user has not subcribed any channel
    // }

    return res.status(200)
                .json(new ApiResponse(200, channelSubscribed, "Subscriber subscribed channels fetched successfully"));

})


export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels,

}