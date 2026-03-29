import express from "express";
import uploadDocument from "../Controllers/documentController.js";
import upload from "../../Utils/multer.js";

const router=express.Router();

router.post("/",upload.single("file"),uploadDocument);

export default router;