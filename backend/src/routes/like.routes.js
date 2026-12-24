import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateObjectId } from "../middlewares/validation.middleware.js";
import { getLikedVideos, toggleCommentLike, toggleTweetLike, toggleVideoLike } from "../controllers/like.controller.js";


const router = Router();

router.use(verifyJWT);

router.route("/toggle/video/:videoId").post(validateObjectId("videoId"), toggleVideoLike);
router.route("/toggle/comment/:commentId").post(validateObjectId("commentId"), toggleCommentLike);
router.route("/toggle/tweet/:tweetId").post(validateObjectId("tweetId"), toggleTweetLike);
router.route("/videos").get(getLikedVideos)


export default router;