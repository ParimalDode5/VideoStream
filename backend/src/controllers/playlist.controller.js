import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Playlist } from "../models/playlist.models.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.models.js";
import { Video } from "../models/video.models.js";


const createPlaylist = asyncHandler( async(req, res) => {

    // name , description from frontend - req.body
    // create playlist in db
    // send response

    const { name , description } = req.body;

    if([name, description].some((field) => field?.trim() === "")) {

                throw new ApiError(400, "Name and Description both fields are required");
    }

    const createdPlaylist = await Playlist.create(
        {
            name,
            description,
            owner: req.user._id
        }
    )

    if(!createdPlaylist) {
        throw new ApiError(500, "Failed to create playlist");
    }

    return res.status(201)
                .json(new ApiResponse(201, createdPlaylist, "Playlist created successfully"));


})


const getUserPlaylists = asyncHandler( async(req, res) => {

    // take userId from url params
    // find all playlists of user
    // send response

    const { userId } = req.params;

    const user = await User.findById(userId);

    if(!user) {
        throw new ApiError(404, "User not found");
    }

    const playlists = await User.aggregate([

        {
            $match: {
                _id : new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $lookup: {
                from: "playlists",
                localField: "_id",
                foreignField: "owner",
                as: "playlists"
            }
        },
        {
            $project: {
                playlists : 1
            }
        }
    ])

    // no need for aggregation because aggregate() returns an array. For a user with no playlists, returns empty array
    // if(!playlists) {
    //     throw new ApiError(500, "Failed to get user playlists");
    // }

    return res.status(200)
                .json(new ApiResponse(200, playlists[0], "Playlists fetched successfully"));
})


const getPlaylistById = asyncHandler(async( req, res) => {

    // get playlist by id

    // steps
    // take the playlist id from url params
    // check the playlist exists
    // return the playlist


    const { playlistId } = req.params;

    const playlist = await Playlist.findById(playlistId);

    if(!playlist) {
        throw new ApiError(404, "Playlist not found");
    }

    return res.status(200)
                .json(new ApiResponse(200, playlist, "Playlist fetched successfully"));

})


const addVideoToPlaylist = asyncHandler( async(req, res) => {

    // take playlistId, videoId from url params
    // check the playlist exists
    // check the video exists
    // update the playlist

    const { playlistId , videoId } = req.params;

    const playlist = await Playlist.findById(playlistId);

    if(!playlist) {
        throw new ApiError(404, "Playlist not found");
    }

    if(req.user._id.toString() !== playlist.owner.toString()) {
        throw new ApiError(403, "You are not authorized to add video to this playlist");
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    const addVideo = await Playlist.findByIdAndUpdate(
        playlistId,
        {
            // $push: {          // duplicates data can be send
            //     videos: videoId
            // }

            $addToSet: {
                videos: videoId
            }
        },
        { new : true }
    )

    if(!addVideo) {
        throw new ApiError(500, "Failed to add video to playlist");
    }

    return res.status(200)
                .json(new ApiResponse(200, addVideo, "Video added in playlist successfully"))
})


const removeVideoFromPlaylist = asyncHandler( async(req, res) => {

    // take playlistId , videoId from url params
    // check playlist exists
    // check the owner matched
    // check video exists
    // delete the video from playlist
    // send the response

    const { playlistId, videoId } = req.params;

    const playlist = await Playlist.findById(playlistId);
    const video = await Video.findById(videoId);

    if(!playlist) {
        throw new ApiError(404, "Playlist not found");
    }
    // if(!video) {
    //     throw new ApiError(404, "Video not found");
    // }

    if(req.user._id.toString() !== playlist.owner.toString()) {
        throw new ApiError(403, "You are not authorized to remove video from this playlist");
    }

    const removedVideo = await Playlist.findByIdAndUpdate(
        playlistId,
        {
            $pull: {
                videos: videoId
            }
        },
        { new : true }
    );

    if(!removedVideo) {
        throw new ApiError(500, "Failed to remove video from playlist");
    }

    return res.status(200)
                .json(new ApiResponse(200, removedVideo, "Video is successfully removed from Playlist"));

})


const deletePlaylist = asyncHandler ( async(req, res) => {

    // take the playlistId from the url params
    // check the playlist exists
    // delete the playlist from db
    // send res

    const { playlistId } = req.params;

    const playlist = await Playlist.findById(playlistId);

    if(!playlist) {
        throw new ApiError(404, "Playlist not found");
    }

    if(req.user._id.toString() !== playlist.owner.toString()) {
        throw new ApiError(403, "You are not authorized to delete this playlist");
    }

    const delPlaylist = await Playlist.findByIdAndDelete(playlistId);

    if(!delPlaylist) {
        throw new ApiError(500, "Failed to delete playlist");
    }

    return res.status(200)
                .json(new ApiResponse(200, delPlaylist, "Playlist is deleted successfully"));

})


const updatePlaylist = asyncHandler( async(req, res) => {

    // take the playlistid from the url params
    // check the playlist exists
    // check the owner of playlist
    // update name , description of it and update the db
    // send res

    const {playlistId} = req.params;

    const { name, description } = req.body;

    if(!name?.trim() && !description?.trim()) {
        throw new ApiError(400, "At least one field is required to update");
    }

    const playlist = await Playlist.findById(playlistId);

    if(!playlist) {
        throw new ApiError(404, "Playlist not found");
    }

    if(req.user._id.toString() !== playlist.owner.toString()) {
        throw new ApiError(403, "You are not authorized to update this playlist");
    }

    const update = {}

    if(name?.trim()) {
        update.name = name.trim();
    }

    if(description?.trim()) {
        update.description = description.trim();
    }

    const update_playlist = await Playlist.findByIdAndUpdate(
        playlistId,
        {
            $set: update
        },
        { new : true }
    )

    if(!update_playlist) {
        throw new ApiError(500, "Failed to update playlist");
    }

    return res.status(200)
                .json(new ApiResponse(200, update_playlist, "Playlist data is updated successfully"))
})


export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}