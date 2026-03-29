import express from "express";
import getDocumentById from "../Controllers/getDocument.js";

const router =express.Router();

router.get("/:id",getDocumentById);

export default router;