import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateObjectId } from "../middlewares/validation.middleware.js";
import { addVideoToPlaylist, createPlaylist, deletePlaylist, getPlaylistById, getUserPlaylists, removeVideoFromPlaylist, updatePlaylist } from "../controllers/playlist.controller.js";


const router = Router();

router.use(verifyJWT);

router.route("/").post(createPlaylist);

router.route("/user/:userId").get(validateObjectId("userId"), getUserPlaylists);

router.route("/:playlistId").get(validateObjectId("playlistId"), getPlaylistById)
                            .delete(validateObjectId("playlistId"), deletePlaylist)
                            .patch(validateObjectId("playlistId"), updatePlaylist);

router.route("/add/:playlistId/:videoId").patch(validateObjectId("playlistId", "videoId"), addVideoToPlaylist)

router.route("/remove/:playlistId/:videoId").patch(validateObjectId("playlistId", "videoId"), removeVideoFromPlaylist);


export default router;