import { Router } from "express";
import { uploadImage, uploadMedia, validateUploadedFiles } from "../middlewares/multer.middlewares.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateObjectId } from "../middlewares/validation.middleware.js";
import { deleteVideo, getAllVideos, getVideoById, publishVideo, registerVideoView, togglePublishStatus, updateVideo } from "../controllers/video.controller.js"

const router = Router();

router.route("/publish-video").post(
    verifyJWT,
    uploadMedia.fields([
        {
            name: "video",
            maxCount: 1
        },
        {
            name: "thumbnail",
            maxCount: 1
        }
    ]),
    validateUploadedFiles,
    publishVideo
)


// router.route("/videos/:videoId").get(verifyJWT, getVideoById);
// router.route("/videos/:videoId").patch(verifyJWT, updateVideo);
// router.route("/videos/:videoId").delete(verifyJWT, deleteVideo);

router.route("/:videoId")
    .get(verifyJWT, validateObjectId("videoId"), getVideoById)
    .patch(verifyJWT,
            validateObjectId("videoId"),
            uploadImage.fields([
                {
                    name: "thumbnail",
                    maxCount: 1
                }
            ]),
            validateUploadedFiles,
            updateVideo)
    .delete(verifyJWT, validateObjectId("videoId"), deleteVideo);

router.route("/").get(verifyJWT, getAllVideos);
router.route("/:videoId/toggle-publish").patch(verifyJWT, validateObjectId("videoId"), togglePublishStatus);
router.route("/:videoId/view").post(verifyJWT, validateObjectId("videoId"), registerVideoView);


export default router;