import Grn from "../Models/grn.model.js";
import Invoice from "../Models/invoice.model.js";
import PO from "../Models/po.model.js";

const getDocumentById=async(req,res)=>{
    try{
        const {id}=req.params;

        //try to find doc in all collections

        let document=await PO.findById(id);

        if(!document){
            document=await Grn.findById(id);
        }
        if(!document){
            document=await Invoice.findById(id);
        }

        if(!document){
            return res.status(404).json({message:"Document not found with the provided id"});
        }
        return res.status(200).json({message:"Document fetched successfully",data:document});

    }
    catch(error){
        return res.status(500).json({
            message:"Error occurred while fetching document by id",
            error:error.message
        });  
    }
}

export default getDocumentById;