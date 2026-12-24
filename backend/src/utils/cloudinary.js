import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

// Configuration
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const safeUnlink = (localFilePath) => {
    if (!localFilePath) return;
    try {
        if (fs.existsSync(localFilePath)) {
            fs.unlinkSync(localFilePath);
        }
    } catch (err) {
        console.error(`Failed to remove temporary file ${localFilePath}:`, err?.message);
    }
};

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if (!localFilePath) {
            return null;
        }
        const uploadOptions = {
            resource_type: "auto",
        };
        const folder = process.env.CLOUDINARY_UPLOAD_FOLDER?.trim();
        if (folder) {
            uploadOptions.folder = folder;
        }
        const response = await cloudinary.uploader.upload(localFilePath, uploadOptions);

        safeUnlink(localFilePath);
        return response;
    } catch (error) {
        safeUnlink(localFilePath);
        console.error("Cloudinary upload failed:", error?.message);
        return null;
    }
};

const removeFileFromCloudinary = async (filePublicID, resourceType = "image") => {
    try {
        if (!filePublicID) {
            return null;
        }

        const response = await cloudinary.uploader.destroy(filePublicID, {
            resource_type: resourceType,
            invalidate: true,
        });

        if (response?.result === "ok" || response?.result === "not found") {
            return response;
        }

        console.error(
            `Cloudinary delete did not succeed for public_id=${filePublicID} (resource_type=${resourceType}):`,
            response?.result
        );
        return null;
    } catch (error) {
        console.error(
            `Cloudinary delete error for public_id=${filePublicID} (resource_type=${resourceType}):`,
            error?.message
        );
        return null;
    }
};

export { uploadOnCloudinary, removeFileFromCloudinary, safeUnlink };
