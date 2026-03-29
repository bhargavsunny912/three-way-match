import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  itemCode: {
    type: String,
    required: true
  },
  description: String,
  quantity: {
    type: Number,
    required: true
  }
});

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    required: true,
    unique: true
  },
  poNumber: {
    type: String,
    required: true
  },
  invoiceDate: {
    type: Date,
    required: true
  },
  items: [itemSchema]
}, { timestamps: true });

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;