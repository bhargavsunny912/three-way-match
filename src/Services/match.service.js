import Grn from "../Models/grn.model.js";
import Invoice from "../Models/invoice.model.js";
import PO from "../Models/po.model.js";

const matchDocuments = async (poNumber) => {
    const result = {
        poNumber,
        status: "",
        reasons: [],
        documents: {}
    };

    const pos = await PO.findOne({ poNumber });
    const invoices = await Invoice.find({ poNumber });
    const grns = await Grn.find({ poNumber });

    result.documents = { pos, invoices, grns };

    // check all three document types are present
    if (!pos || invoices.length === 0 || grns.length === 0) {
        result.status = "insufficient_documents";
        return result;
    }

    let errors = [];
    let partialDocuments = false;

    let grnMap = {};
    let invoiceMap = {};

    // aggregate quantities across all GRNs
    grns.forEach((grn) => {
        grn.items.forEach((g) => {
            if (!grnMap[g.itemCode]) grnMap[g.itemCode] = 0;
            grnMap[g.itemCode] += g.receivedQuantity;
        });
    });

    // aggregate quantities across all Invoices
    invoices.forEach((invoice) => {
        invoice.items.forEach((i) => {
            if (!invoiceMap[i.itemCode]) invoiceMap[i.itemCode] = 0;
            invoiceMap[i.itemCode] += i.quantity;
        });
    });

    // build a set of valid itemCodes from the PO for missing-item detection
    const poItemCodes = new Set(pos.items.map((item) => item.itemCode));

    // check for items in GRN not present in PO
    Object.keys(grnMap).forEach((itemCode) => {
        if (!poItemCodes.has(itemCode)) {
            errors.push(`item_missing_in_po for itemCode ${itemCode} (found in GRN)`);
        }
    });

    // check for items in Invoice not present in PO
    Object.keys(invoiceMap).forEach((itemCode) => {
        if (!poItemCodes.has(itemCode)) {
            errors.push(`item_missing_in_po for itemCode ${itemCode} (found in Invoice)`);
        }
    });

    // validate each PO item against aggregated GRN and Invoice quantities
    pos.items.forEach((item) => {
        const poQty = item.itemQuantity;
        const grnQty = grnMap[item.itemCode] || 0;
        const invoiceQty = invoiceMap[item.itemCode] || 0;

        if (grnQty > poQty) {
            errors.push(`grn_qty_exceeds_po_qty for itemCode ${item.itemCode}`);
        }

        if (invoiceQty > grnQty) {
            errors.push(`invoice_qty_exceeds_grn_qty for itemCode ${item.itemCode}`);
        }

        if (invoiceQty > poQty) {
            errors.push(`invoice_qty_exceeds_po_qty for itemCode ${item.itemCode}`);
        }

        if (poQty > grnQty || poQty > invoiceQty) {
            partialDocuments = true;
        }
    });

    // check invoice dates against PO date
    invoices.forEach((invoice) => {
        const invoiceDate = new Date(invoice.invoiceDate);
        const poDate = new Date(pos.poDate);
        if (invoiceDate > poDate) {
            errors.push(`invoice_date_after_po_date for invoiceNumber ${invoice.invoiceNumber}`);
        }
    });

    if (errors.length === 0) {
        result.status = partialDocuments ? "partially_matched" : "matched";
    } else {
        result.status = "mismatch";
        result.reasons = errors;
    }

    return result;
};

export default matchDocuments;