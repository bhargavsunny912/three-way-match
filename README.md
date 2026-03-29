# Three-Way Match Engine

## Approach

Documents (PO, GRN, Invoice) are uploaded as files, parsed into structured JSON using the Gemini API, and stored in MongoDB. They are linked by `poNumber`. Matching is computed on-demand by fetching all related documents and running item-level validations.

---

## Data Model

| Collection | Cardinality | Key Fields |
|---|---|---|
| PO | 1 per `poNumber` | `poNumber`, `poDate`, `vendorName`, `items[]` |
| GRN | Many per `poNumber` | `grnNumber`, `poNumber`, `grnDate`, `items[]` |
| Invoice | Many per `poNumber` | `invoiceNumber`, `poNumber`, `invoiceDate`, `items[]` |

Each `items[]` entry contains `itemCode`, `description`, and a quantity field.

---

## Parsing Flow

1. Client uploads a file with a `documentType` (`po`, `grn`, or `invoice`)
2. File is base64-encoded and sent to **Gemini 2.5 Flash** with a type-specific prompt
3. Prompt instructs Gemini to return only valid JSON in a fixed schema
4. Response is cleaned of markdown fencing, parsed, and saved to MongoDB

---

## Matching Logic

Quantities are aggregated across all GRNs and all Invoices for a `poNumber` before comparing at the item level using `itemCode` as the matching key.

**Why `itemCode`:** It is the most stable identifier across all three document types. Descriptions vary between vendors and SKUs are not always present, but `itemCode` is consistently extractable and required in all three schemas.

### Validation rules

| Rule | Reason if violated |
|---|---|
| GRN quantity ≤ PO quantity | `grn_qty_exceeds_po_qty` |
| Invoice quantity ≤ total GRN quantity | `invoice_qty_exceeds_grn_qty` |
| Invoice quantity ≤ PO quantity | `invoice_qty_exceeds_po_qty` |
| Invoice date ≤ PO date | `invoice_date_after_po_date` |

### Status values

- `matched` — no violations, quantities fully received and invoiced
- `partially_matched` — no violations, but quantities not yet complete
- `mismatch` — one or more rules violated
- `insufficient_documents` — PO, GRN, and Invoice are not all present

---

## Out-of-Order Upload Handling

Documents are stored independently as soon as they arrive — no document depends on another being present first. Matching is computed on-demand each time `GET /match/:poNumber` is called, so the result always reflects whatever documents are currently available. An Invoice uploaded before its PO is stored normally; the match returns `insufficient_documents` until the remaining documents arrive.

---

## Assumptions

- `itemCode` is consistent across PO, GRN, and Invoice for the same item
- Each `poNumber` maps to exactly one PO (enforced by a unique index)
- Uploaded files are in a format Gemini can parse (PDF, image, etc.)
- Gemini returns well-formed JSON matching the expected schema

---

## Tradeoffs

- **Matching is computed on request, not stored.** Keeps the implementation simple and results always fresh. At higher volume, pre-computing and caching the match result (invalidated on upload) would be more efficient.
- **Sequential collection search in `GET /documents/:id`.** Checks PO → GRN → Invoice in order rather than requiring the caller to pass a `documentType`. Simple but does up to 3 DB queries per request.
- **No background job queue.** Matching is synchronous and on-demand. A queue (e.g. BullMQ) would allow async re-matching and notifications when a new document completes a set.

---

## What I Would Improve With More Time

- Add input validation with Zod or Joi on all request bodies
- Detect and return `item_missing_in_po` when GRN or Invoice contains an itemCode not in the PO
- Add authentication (JWT)
- Add Swagger/OpenAPI documentation
- Write unit tests for the match service covering edge cases (partial GRNs, multiple invoices, missing items)