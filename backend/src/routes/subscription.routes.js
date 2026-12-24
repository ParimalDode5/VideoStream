import { Router } from "express";
import { toggleSubscription, getUserChannelSubscribers, getSubscribedChannels } from "../controllers/subscription.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateObjectId } from "../middlewares/validation.middleware.js";


const router = Router();

router.use(verifyJWT);  // Apply verifyJWT middleware to all the routes in this file


router.route("/channel/:channelId")
                    .post(validateObjectId("channelId"), toggleSubscription)
                    .get(validateObjectId("channelId"), getUserChannelSubscribers);


router.route("/user/:subscriberId").get(validateObjectId("subscriberId"), getSubscribedChannels);

export default router;