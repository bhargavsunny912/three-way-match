import mongoose from "mongoose";

const itemSchema=new mongoose.Schema({
    itemCode:{
        type:String,
        required:true
    },
    itemDescription:{
        type:String
    },
    itemQuantity:{
        type:Number,
        required:true
    }
},{timestamps:true});

const poSchema=new mongoose.Schema({
    poNumber:{
        type:String,
        required:true,
        unique:true
    },
    poDate:{
        type:Date,
        required:true
    },
    vendorName:{
        type:String,
    },
    items:[itemSchema]
},{timestamps:true});

const PO=mongoose.model("PO",poSchema);

export default PO;