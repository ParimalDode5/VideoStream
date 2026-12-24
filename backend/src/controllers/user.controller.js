import { ApiError } from "../utils/ApiError.js";
import {asyncHandler} from "../utils/asyncHandler.js"
import { User } from "../models/user.models.js";
import {removeFileFromCloudinary, safeUnlink, uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    const configuredSameSite = process.env.COOKIE_SAME_SITE?.toLowerCase();
    const sameSite =
        configuredSameSite === "none" || configuredSameSite === "strict" || configuredSameSite === "lax"
            ? configuredSameSite
            : isProduction
              ? "none"
              : "lax";

    return {
        httpOnly: true,
        secure: isProduction || sameSite === "none",
        sameSite,
        path: "/",
    };
};

const generateAccessAndRefreshTokens = (async(userId) =>  {

    try {
        const user = await User.findById(userId);

        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        // we save refresh token in our Database also, so the user no need to login again after access token expire
        // then if access token expired, we check current user refresh token with the db refresh token

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave : false })

        return {accessToken, refreshToken}

    }
    catch (error) {
        console.log(error);
        throw new ApiError(500, "something went wrong while generating refreshing and access token")
    }
})


const registerUser = asyncHandler( async (req, res) => {

    // get user details from frontend
    // validation - not empty
    // check if user already exists: username, email
    // check for images, check for avatar
    // upload them to cloudinary, avatar
    // create user object - create entry in db
    // remove password and refresh token field from response
    // check for user creation
    // if yes then return response else error


    const {fullName, email, username, password} = req.body;
    console.log("email : ",email);
    console.log("username: ",username);
    console.log("pass : ", password);


    // if(fullName === "") {
    //     throw new ApiError(400, "fullname is required")
    // }

    if(
        [fullName, email, username, password].some((field) =>
        field?.trim() === "")
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({
        $or : [{ username }, { email }]
    })

    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0) {
        coverImageLocalPath = req.files.coverImage[0].path;
    }

    if(existedUser) {
        safeUnlink(avatarLocalPath);
        safeUnlink(coverImageLocalPath);
        throw new ApiError(409, "User with email or username already exists")
    }

    if(!avatarLocalPath) {
        safeUnlink(coverImageLocalPath);
        throw new ApiError(400, "Avatar file is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if(!avatar?.secure_url && !avatar?.url) {
        safeUnlink(coverImageLocalPath);
        throw new ApiError(500, "Error uploading avatar to cloudinary")
    }

    const coverImage = coverImageLocalPath
        ? await uploadOnCloudinary(coverImageLocalPath)
        : null;

    if(coverImageLocalPath && !coverImage?.secure_url && !coverImage?.url) {
        await removeFileFromCloudinary(avatar.public_id, "image");
        throw new ApiError(500, "Error uploading cover image to cloudinary")
    }

    let createdUser;
    try {
        const user = await User.create({
            fullName,
            avatar : avatar.secure_url || avatar.url,
            avatarPublicID: avatar.public_id,
            coverImage: coverImage?.secure_url || coverImage?.url || "",
            coverImagePublicID: coverImage?.public_id || "",
            email,
            username: username.toLowerCase(),
            password,
        })

        createdUser = await User.findById(user._id).select(
            "-password -refreshToken"
        )
    } catch (error) {
        await Promise.all([
            removeFileFromCloudinary(avatar.public_id, "image"),
            coverImage?.public_id ? removeFileFromCloudinary(coverImage.public_id, "image") : Promise.resolve(),
        ]);
        throw error;
    }

    if(!createdUser) {
        await Promise.all([
            removeFileFromCloudinary(avatar.public_id, "image"),
            coverImage?.public_id ? removeFileFromCloudinary(coverImage.public_id, "image") : Promise.resolve(),
        ]);
        throw new ApiError(500, "Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "user registered successfully")
    )


})


const loginUser = asyncHandler( async (req, res) => {

    // take input of user from frontend - username or email and password
    // check the username with password - if matched then give access to home page. if not then throw error of 400
    // if user login then generate refresh token from their we will generate access token


    // in simple words -->
    // req body -> data
    // username or email
    // find the user
    // password check
    // access and refresh token
    // send with the cookie
    // send response

    const {email, username, password} = req.body;

    if(!username && !email) {
        throw new ApiError(400, "Username or email is required");
    }

    const user = await User.findOne({
        $or: [ {username} , {email} ]
    })

    if(!user) {
        throw new ApiError(400, "user does not exists")
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid) {
        throw new ApiError(401, "Invalid user credentials");
    }

    const {accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = getCookieOptions();

    return res.status(200).cookie("accessToken", accessToken, options)
                          .cookie("refreshToken", refreshToken, options)
                          .json(
                            new ApiResponse(200,
                                {
                                    user: loggedInUser, accessToken, refreshToken
                                },
                                "user logged in successfully"
                            )
                          )
})


const logoutUser = asyncHandler( async(req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset : {
                refreshToken: 1
            }
        },
        {
            new: true
        }
    )

    const options = getCookieOptions();

    return res.status(200)
                .clearCookie("accessToken", options)
                .clearCookie("refreshToken", options)
                .json(new ApiResponse(200, {}, "User logged out"))
})


const refreshAccessToken = asyncHandler( async(req, res) => {

    try {
        const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

        if(!incomingRefreshToken) {
            throw new ApiError(401, "unauthorized request -Refresh token is required")
        }

        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);

        const user = await User.findById(decodedToken?._id);

        if(!user) {
            throw new ApiError(401, "unauthorized request - invalid refresh token")
        }

        if(incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(401, "unauthorized request - refresh token does not match")
        }

        const options = getCookieOptions();

        const {accessToken, refreshToken: newRefreshToken} = await generateAccessAndRefreshTokens(user._id);

        return res.status(200)
                  .cookie("accessToken", accessToken, options)
                  .cookie("refreshToken", newRefreshToken, options)
                  .json(
                    new ApiResponse(
                        200,
                        {accessToken, refreshToken: newRefreshToken},
                        "Access token refreshed successfully"
                    )
                  )

    } catch (error) {
        throw new ApiError(401, error?.message || "invalid refresh token")
    }

})


const changeCurrentPassword = asyncHandler( async(req, res) => {

    const {oldPassword, newPassword, confirmPassword} = req.body

    if(newPassword !== confirmPassword) {
        throw new ApiError(400, "new Password and confirm password does not match");
    }

    const user = await User.findById(req.user?._id);

    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

    if(!isPasswordCorrect) {
        throw new ApiError(400, "Invalid Old Password");
    }

    user.password = newPassword;
    await user.save( {validateBeforeSave: false})


    return res.status(200)
                .json(new ApiResponse(200, {}, "Password changed successfully"));
})


const getCurrentUser = asyncHandler( async(req, res) => {
    return res.status(200)
                .json(new ApiResponse(200, req.user, "current user fetched successfully"))
})


const updateAccountDetails = asyncHandler( async(req, res) => {

    const {fullName, email} = req.body;

    if(!fullName && !email) {
        throw new ApiError(400, "All fields are required")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                fullName : fullName,
                email  // both method are right
            }
        },
        {new: true}
    ).select("-password")


    return res.status(200)
                .json(new ApiResponse(200, user, "Account details updated sucessfully"))
})


const updateUserAvatar = asyncHandler( async(req, res) => {

    const avatarLocalPath = req.file?.path;

    if(!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if(!avatar?.secure_url && !avatar?.url) {
        throw new ApiError(500, "Error uploading avatar to cloudinary")
    }

    const oldAvatarPublicID = req.user?.avatarPublicID;

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                avatar : avatar.secure_url || avatar.url,
                avatarPublicID: avatar.public_id,
            }
        },
        { new: true}
    ).select("-password -refreshToken")

    if(!user) {
        await removeFileFromCloudinary(avatar.public_id, "image");
        throw new ApiError(404, "User not found")
    }

    if(oldAvatarPublicID) {
        const imageRemove = await removeFileFromCloudinary(oldAvatarPublicID, "image");
        if(!imageRemove) {
            console.error(`Failed to remove old avatar from Cloudinary (public_id=${oldAvatarPublicID})`);
        }
    }

    return res.status(200)
                .json(new ApiResponse(200, user, "Avatar is uploaded successfully"))

})


const updateUserCoverImage = asyncHandler( async(req, res) => {

    const coverImageLocalPath = req.file?.path;

    if(!coverImageLocalPath) {
        throw new ApiError(400, "Cover image is missing")
    }

    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if(!coverImage?.secure_url && !coverImage?.url) {
        throw new ApiError(500, "Error uploading cover image to cloudinary")
    }

    const oldCoverImagePublicID = req.user?.coverImagePublicID;

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set : {
                coverImage: coverImage.secure_url || coverImage.url,
                coverImagePublicID: coverImage.public_id
            }
        },
        { new: true}
    ).select("-password -refreshToken")

    if(!user) {
        await removeFileFromCloudinary(coverImage.public_id, "image");
        throw new ApiError(404, "User not found")
    }

    if(oldCoverImagePublicID) {
        const imageRemove = await removeFileFromCloudinary(oldCoverImagePublicID, "image");
        if(!imageRemove) {
            console.error(`Failed to remove old cover image from Cloudinary (public_id=${oldCoverImagePublicID})`);
        }
    }

    return res.status(200)
                .json(new ApiResponse(200, user, "Cover Image uploaded successfully"))
})


const getUserChannelProfile = asyncHandler ( async(req, res) => {

    const {username} = req.params;

    if(!username?.trim()) {
        throw new ApiError(400, "username is missing")
    }

    // User.find({username})

    const channel = await User.aggregate([
        { // First Pipeline  -- match the user
            $match : {
                username : username?.toLowerCase()
            }
        },
        { // second pipeline  -- count of Subscriber
            $lookup : {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"
            }
        },
        {  // third pipeline -- count of Subscribed to channels
            $lookup: {
                from : "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo"
            }
        },
        {    // 4th
            $addFields: {
                subscribersCount : {
                    $size: "$subscribers"
                },
                channelsSubscribedToCount : {
                    $size: "$subscribedTo"
                },
                isSubscribed: {
                    $cond: {
                        if : {$in: [req.user?._id, "$subscribers.subscriber"]},
                        then: true,
                        else: false
                    }
                }
            }
        },
        {   // 5th
            $project: {
                fullName: 1,
                username: 1,
                subscribersCount: 1,
                channelsSubscribedToCount: 1,
                isSubscribed: 1,
                avatar: 1,
                coverImage: 1,
                email: 1,

            }
        }
    ])


    if(!channel?.length) {
        throw new ApiError(404, "channel does not exists")
    }


    return res.status(200)
                .json(new ApiResponse(200, channel[0], "User Channel fetched successfully"))
})


const getWatchHistory = asyncHandler( async(req, res) => {

    const user = await User.aggregate([
        {
            $match: {
                _id : new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup : {
                from: "videos",  // we write model name so, small first letter and in last "s"
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",

                pipeline: [   // nested pipeline
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",

                            pipeline: [
                                {
                                    $project: {
                                        fullName: 1,
                                        username: 1,
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            owner: {
                                $first: "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res.status(200)
                .json(new ApiResponse(200, user[0].watchHistory , "Watch history fetched successfully"))

})

export {registerUser,
        loginUser,
        logoutUser,
        refreshAccessToken,
        changeCurrentPassword,
        getCurrentUser,
        updateAccountDetails,
        updateUserAvatar,
        updateUserCoverImage,
        getUserChannelProfile,
        getWatchHistory,
    };