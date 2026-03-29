import express, { urlencoded } from "express";
import dotenv from "dotenv";
import connectToDb from "./Configs/connection.js";
import uploadRouter from "./Routes/documentRoute.js";
import matchRouter from "./Routes/matchRouter.js";
import getDocumentByIdRouter from "./Routes/getMatchRoute.js";

dotenv.config({quiet:true});

const app=express();

const PORT=process.env.PORT;

connectToDb()

app.use(express.json());
app.use(urlencoded({extended:true}));

app.get("/",(req,res)=>{
    console.log("server is running");
})

app.use("/documents/upload",uploadRouter);
app.use("/match", matchRouter);
app.use("/documents",getDocumentByIdRouter);

app.listen(PORT,()=>{
    console.log(`Server is running at port ${PORT}`);
});
