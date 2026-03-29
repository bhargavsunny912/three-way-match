import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({quiet:true});

const uri=process.env.MONGODB_URI;

async function connectToDb() {
    await mongoose.connect(uri)
    .then((res)=>console.log("Connected to Mongodb"))
    .catch((err)=>console.log("Mongodb connection error",err));
}

export default connectToDb;