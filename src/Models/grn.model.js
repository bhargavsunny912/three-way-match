import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  itemCode: {
    type: String,
    required: true
  },
  description: String,
  receivedQuantity: {
    type: Number,
    required: true
  }
});

const grnSchema = new mongoose.Schema({
  grnNumber: {
    type: String,
    required: true,
    unique: true
  },
  poNumber: {
    type: String,
    required: true
  },
  grnDate: {
    type: Date,
    required: true
  },
  items: [itemSchema]
}, { timestamps: true });

const Grn = mongoose.model("GRN", grnSchema);

export default Grn;