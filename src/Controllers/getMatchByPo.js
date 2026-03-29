import matchDocuments from "../Services/match.service.js";

const matchController_getMatchByPoNumber=async(req,res)=>{
    try{
        const {poNumber}=req.params;

        const matchResult=await matchDocuments(poNumber);

        res.status(200).json({message:"Match result fetched successfully",data:matchResult});

    }
    catch(error){
        return res.status(500).json({
            message:"Error occurred while fetching match by PO number",
            error:error.message
        })
    }

}

export default matchController_getMatchByPoNumber;