// require('dotenv').config({path : './env'})
import dotenv from "dotenv"
import connectDb from "./db/index.js";
import dns from "dns"
import { app } from "./app.js";

// change dns
dns.setServers(["1.1.1.1", "8.8.8.8"]);

dotenv.config({
    path: './.env'
})

connectDb()
    .then(() => {
        app.listen(process.env.PORT || 8000 , () => {
            console.log(`Server is running on port ${process.env.PORT || 8000}`);
        })
    })
    .catch((err) => {
        console.error("Error connecting to the database: ", err);
    })



/*   -- first method
import mongoose from "mongoose";
import { DB_NAME } from "./constants";
import express from "express";
const app = express();

;( async() => {

    try{
        await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
        app.on("error", (error) => {
            console.log("error: ", error);
            throw error;
        })

        app.listen(process.env.PORT, () => {
            console.log(`Server is running on port ${process.env.PORT}`);
        })
    }
    catch(error) {
        console.error("Error : ",error);
        throw error;
    }
})()

*/