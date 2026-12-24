import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDb = async() => {
    try{
        const dbName = process.env.DB_NAME?.trim() || DB_NAME;
        const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URI}/${dbName}`)
        console.log(`\n MongoDB connected !! DB Host: ${connectionInstance.connection.host} (db: ${dbName})`)
    }
    catch(error) {
        console.log("Mongodb connection error", error);
        process.exit(1)
    }
}

export default connectDb