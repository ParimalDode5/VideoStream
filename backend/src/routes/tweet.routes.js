import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateObjectId } from "../middlewares/validation.middleware.js";
import { createTweet, deleteTweet, getUserTweets, updateTweet } from "../controllers/tweet.controller.js";


const router = Router();

router.use(verifyJWT);

router.route("/").post(createTweet);
router.route("/user/:userId").get(validateObjectId("userId"), getUserTweets);
router.route("/tweet/:tweetId").patch(validateObjectId("tweetId"), updateTweet)
                               .delete(validateObjectId("tweetId"), deleteTweet);


export default router;
