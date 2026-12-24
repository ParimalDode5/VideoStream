import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateObjectId } from "../middlewares/validation.middleware.js";
import { addComment, deleteComment, getVideoComments, updateComment } from "../controllers/comment.controller.js";


const router = Router();

router.use(verifyJWT);

router.route("/:videoId").post(validateObjectId("videoId"), addComment)
                         .get(validateObjectId("videoId"), getVideoComments);

router.route("/comment/:commentId").delete(validateObjectId("commentId"), deleteComment)
                           .patch(validateObjectId("commentId"), updateComment);

export default router;