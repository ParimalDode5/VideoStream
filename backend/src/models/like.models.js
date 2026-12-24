import mongoose, { mongo } from "mongoose";


const likeSchema = new mongoose.Schema(
    {
        comment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment"
        },

        video: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Video"
        },

        likedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },

        tweet: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Tweet"
        }
    },
    {
        timestamps: true
    }
)

// avoids duplication in database
// likeSchema.index(
//     { video: 1, likedBy:1 },
//     { unique: true, sparse: true}
// );

// likeSchema.index(
//     { comment: 1, likedBy: 1},
//     { unique: true, sparse: true}
// );

// likeSchema.index(
//     { tweet: 1, likedBy: 1},
//     { unique: true, sparse: true}
// );

likeSchema.index(
    { video: 1, likedBy: 1 },
    {
        unique: true,
        partialFilterExpression: {
            video: { $exists: true }
        }
    }
);

likeSchema.index(
    { comment: 1, likedBy: 1 },
    {
        unique: true,
        partialFilterExpression: {
            comment: { $exists: true }
        }
    }
);

likeSchema.index(
    { tweet: 1, likedBy: 1 },
    {
        unique: true,
        partialFilterExpression: {
            tweet: { $exists: true }
        }
    }
);


export const Like = mongoose.model("Like", likeSchema)