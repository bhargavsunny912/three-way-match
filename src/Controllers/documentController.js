import PO from "../Models/po.model.js";
import Invoice from "../Models/invoice.model.js";
import Grn from "../Models/grn.model.js";
import parseDocumentWithGemini from "../Services/gemini.service.js";
import matchDocuments from "../Services/match.service.js";

const uploadDocument = async (req, res) => {

    try {
        const { documentType } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: "File is required, upload file" });
        }

        if (!["po", "grn", "invoice"].includes(documentType)) {
            return res.status(400).json({ message: "Incorrect document type, upload valid document" });
        }

        const parseData = await parseDocumentWithGemini(req.file, documentType);

        let dbData;

        if (documentType === "po") {
            dbData = await PO.create(parseData);
        } else if (documentType === "grn") {
            dbData = await Grn.create(parseData);
        } else if (documentType === "invoice") {
            dbData = await Invoice.create(parseData);
        }

        // trigger matching after every upload
        const matchResult = await matchDocuments(parseData.poNumber);

        res.status(201).json({
            message: "Data parsed and stored in db",
            data: dbData,
            matchResult
        });

    } catch (error) {

        // handle duplicate PO
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Duplicate document: a record with this number already exists",
                reason: "duplicate_po"
            });
        }

        return res.status(500).json({
            message: "File upload failed, retry later",
            error: error.message
        });
    }

};

export default uploadDocument;