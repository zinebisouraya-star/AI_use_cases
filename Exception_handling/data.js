// ============================================================
// Mock Exception Data & Decision Trees
// ============================================================

const EXCEPTIONS = [
  {
    id: "EXC-4501",
    invoiceId: "INV-2025-1042",
    supplier: "Acme Industrial Parts",
    poNumber: "PO-78230",
    amount: 12450.00,
    currency: "EUR",
    type: "missing_grn",
    typeLabel: "Missing Goods Receipt",
    severity: "high",
    description: "Invoice received but no Goods Receipt has been posted for PO-78230. The invoice cannot be processed until delivery is confirmed.",
    createdDate: "2025-04-07",
    dueDate: "2025-04-18",
    daysOpen: 3,
    requestor: "Thomas Weber",
    department: "Operations",
    poLines: [
      { line: 1, description: "Hydraulic Pump Assembly", qty: 10, unit: "EA", price: 845.00, received: 0 },
      { line: 2, description: "Seal Kit HP-200", qty: 50, unit: "EA", price: 49.00, received: 0 },
    ],
  },
  {
    id: "EXC-4487",
    invoiceId: "INV-2025-0988",
    supplier: "Global Logistics GmbH",
    poNumber: "PO-77985",
    amount: 8200.00,
    currency: "EUR",
    type: "price_variance",
    typeLabel: "Price Variance",
    severity: "medium",
    description: "Invoice amount (€8,200.00) exceeds PO amount (€7,500.00). Variance of €700.00 (9.3%) exceeds the 5% tolerance.",
    createdDate: "2025-04-04",
    dueDate: "2025-04-15",
    daysOpen: 6,
    requestor: "Sarah Chen",
    department: "Procurement",
    poLines: [
      { line: 1, description: "Express Freight — Berlin to Munich", qty: 1, unit: "SRV", price: 7500.00, invoicedPrice: 8200.00 },
    ],
  },
  {
    id: "EXC-4472",
    invoiceId: "INV-2025-0955",
    supplier: "TechComponents AG",
    poNumber: "PO-77810",
    amount: 34650.00,
    currency: "EUR",
    type: "quantity_mismatch",
    typeLabel: "Quantity Mismatch",
    severity: "high",
    description: "GRN confirms 90 units received, but invoice claims 110 units. Discrepancy of 20 units (€6,300.00).",
    createdDate: "2025-04-02",
    dueDate: "2025-04-12",
    daysOpen: 8,
    requestor: "Maria Lopez",
    department: "Warehouse",
    poLines: [
      { line: 1, description: "Circuit Board Module CB-500", qty: 110, unit: "EA", price: 315.00, receivedQty: 90 },
    ],
  },
  {
    id: "EXC-4510",
    invoiceId: "INV-2025-1068",
    supplier: "CleanSupply Services",
    poNumber: "PO-78310",
    amount: 3400.00,
    currency: "EUR",
    type: "quality_issue",
    typeLabel: "Quality Hold",
    severity: "medium",
    description: "Goods received but placed on quality hold. 15 of 100 units failed incoming inspection. Invoice blocked pending quality resolution.",
    createdDate: "2025-04-08",
    dueDate: "2025-04-22",
    daysOpen: 2,
    requestor: "Jan Mueller",
    department: "Quality Assurance",
    poLines: [
      { line: 1, description: "Industrial Cleaning Agent CL-40", qty: 100, unit: "EA", price: 34.00, receivedQty: 100, passedQC: 85, failedQC: 15 },
    ],
  },
  {
    id: "EXC-4455",
    invoiceId: "INV-2025-0901",
    supplier: "EuroPack Solutions",
    poNumber: "PO-77650",
    amount: 5600.00,
    currency: "EUR",
    type: "missing_grn",
    typeLabel: "Missing Goods Receipt",
    severity: "critical",
    description: "Invoice is 12 days overdue for processing. No GRN posted. Supplier has sent a payment reminder.",
    createdDate: "2025-03-28",
    dueDate: "2025-04-08",
    daysOpen: 13,
    requestor: "Thomas Weber",
    department: "Operations",
    poLines: [
      { line: 1, description: "Packaging Material PM-220", qty: 2000, unit: "EA", price: 2.80, received: 0 },
    ],
  },
];

// Severity config
const SEVERITY_CONFIG = {
  critical: { label: "Critical", color: "#dc2626", bg: "#fef2f2" },
  high:     { label: "High",     color: "#ea580c", bg: "#fff7ed" },
  medium:   { label: "Medium",   color: "#d97706", bg: "#fffbeb" },
  low:      { label: "Low",      color: "#2563eb", bg: "#eff6ff" },
};

// Exception type config
const TYPE_CONFIG = {
  missing_grn:       { label: "Missing Goods Receipt", icon: "package",    color: "#7c3aed" },
  price_variance:    { label: "Price Variance",        icon: "trending-up", color: "#dc2626" },
  quantity_mismatch: { label: "Quantity Mismatch",     icon: "hash",       color: "#ea580c" },
  quality_issue:     { label: "Quality Hold",          icon: "shield",     color: "#d97706" },
};

// ============================================================
// Decision Trees — the conversational flows
// ============================================================
const DECISION_TREES = {

  missing_grn: {
    start: {
      message: "I can see that **PO {poNumber}** from **{supplier}** has no Goods Receipt posted yet. Let me help you resolve this.\n\nFirst — **have the goods actually been delivered to your location?**",
      options: [
        { label: "Yes, all goods were received", next: "grn_quality_check" },
        { label: "Yes, but only partially", next: "grn_partial" },
        { label: "No, nothing received yet", next: "grn_not_received" },
        { label: "I'm not sure / need to check", next: "grn_unsure" },
      ],
    },
    grn_quality_check: {
      message: "Good — the goods are on site. Before I create the Goods Receipt, I need to confirm:\n\n**Was the quality of the delivered goods acceptable?** (No visible damage, correct specifications, etc.)",
      options: [
        { label: "Yes, quality is fine", next: "grn_confirm_qty" },
        { label: "There were some quality issues", next: "grn_quality_issue" },
      ],
    },
    grn_confirm_qty: {
      message: "Almost there. Let me confirm the quantities against the PO:\n\n{poLinesTable}\n\n**Do the delivered quantities match what's listed above?**",
      options: [
        { label: "Yes, quantities are correct", next: "grn_create_action" },
        { label: "No, quantities differ", next: "grn_qty_differ" },
      ],
    },
    grn_create_action: {
      message: "Everything checks out. Here's what I'll do:\n\n**Proposed Action: Create Goods Receipt**\n| Detail | Value |\n|---|---|\n| PO | {poNumber} |\n| Supplier | {supplier} |\n| Invoice | {invoiceId} |\n| Amount | €{amount} |\n| Lines | All lines — full quantity |\n\nThis will unblock the invoice and move it to the payment queue.\n\n**Shall I proceed?**",
      options: [
        { label: "Yes, create the Goods Receipt", next: "grn_done" },
        { label: "No, let me review first", next: "grn_review" },
      ],
    },
    grn_done: {
      message: "**Goods Receipt created successfully.**\n\n- GRN Reference: **GR-{timestamp}**\n- Invoice **{invoiceId}** has been unblocked\n- 3-way match: **Passed**\n- Estimated payment date: **next payment run**\n\nThe exception **{exceptionId}** is now resolved. Is there anything else I can help with?",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "grn_created",
    },
    grn_partial: {
      message: "Understood — only part of the order was delivered. I can create a **partial Goods Receipt** for what you've received so far.\n\n**Which items/quantities have been delivered?** You can tell me the line items and I'll prepare the partial GRN.\n\n{poLinesTable}",
      options: [
        { label: "Line 1 received in full, Line 2 not yet", next: "grn_partial_confirm" },
        { label: "Let me specify the exact quantities", next: "grn_partial_manual" },
      ],
    },
    grn_partial_confirm: {
      message: "Got it. I'll create a partial GRN for the items received.\n\n**Proposed Action: Create Partial Goods Receipt**\n\nOnce posted, I'll also flag the remaining items as **pending delivery** so the supplier is aware.\n\nFor the invoice, I have two options:\n1. **Process partial payment** for delivered goods only\n2. **Hold the full invoice** until all goods arrive\n\nWhich do you prefer?",
      options: [
        { label: "Process partial payment", next: "grn_partial_done" },
        { label: "Hold until complete delivery", next: "grn_partial_hold" },
      ],
    },
    grn_partial_done: {
      message: "**Partial Goods Receipt created.**\n\n- GRN Reference: **GR-{timestamp}**\n- Partial amount cleared for payment\n- Remaining items flagged as **awaiting delivery**\n- Supplier notified of outstanding items\n\nException **{exceptionId}** status changed to **In Progress**. I'll notify you when the remaining goods arrive.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "partial_grn_created",
    },
    grn_partial_hold: {
      message: "Understood. I'll create the partial GRN but **hold the invoice** until all items are delivered.\n\n- GRN Reference: **GR-{timestamp}**\n- Invoice remains on hold pending full delivery\n- Reminder set for **5 business days** to follow up on remaining items\n\nException **{exceptionId}** status: **Awaiting Full Delivery**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "partial_grn_hold",
    },
    grn_partial_manual: {
      message: "No problem — please provide the received quantities and I'll set up the partial GRN accordingly.\n\nFor now in this demo, let me simulate that you've provided partial quantities.\n\n**Proposed Action: Create Partial Goods Receipt** with your specified quantities.\n\nShall I proceed?",
      options: [
        { label: "Yes, go ahead", next: "grn_partial_done" },
        { label: "Wait, let me re-check", next: "grn_unsure" },
      ],
    },
    grn_not_received: {
      message: "If nothing has been received, we have a few options:\n\n1. **Contact the supplier** — I can send a delivery status inquiry\n2. **Raise a dispute** — if the delivery is significantly overdue\n3. **Reject the invoice** — send it back to the supplier until goods arrive\n\nThe PO expected delivery was already due. **What would you like to do?**",
      options: [
        { label: "Contact supplier for delivery status", next: "grn_contact_supplier" },
        { label: "Raise a dispute", next: "grn_dispute" },
        { label: "Reject and return the invoice", next: "grn_reject" },
      ],
    },
    grn_contact_supplier: {
      message: "I'll send a **delivery status inquiry** to **{supplier}**.\n\n**Draft message:**\n> Dear {supplier},\n>\n> We received invoice {invoiceId} referencing PO {poNumber}, however we have not yet received the corresponding goods. Could you please confirm the delivery status and expected arrival date?\n>\n> Best regards\n\n**Shall I send this?**",
      options: [
        { label: "Yes, send it", next: "grn_contact_sent" },
        { label: "Let me edit the message first", next: "grn_contact_edit" },
      ],
    },
    grn_contact_sent: {
      message: "**Inquiry sent to {supplier}.**\n\n- Email sent to supplier contact\n- Follow-up reminder set for **3 business days**\n- Exception **{exceptionId}** status: **Awaiting Supplier Response**\n\nI'll notify you as soon as they reply.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "supplier_contacted",
    },
    grn_contact_edit: {
      message: "Of course — you can edit the message in your email client. I've pre-filled a draft for you.\n\nIn this demo, let's assume you've reviewed and sent the message.\n\n- Follow-up reminder set for **3 business days**\n- Exception status: **Awaiting Supplier Response**",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "supplier_contacted",
    },
    grn_dispute: {
      message: "I'll initiate a **delivery dispute** for PO **{poNumber}**.\n\n**Proposed Action: Create Dispute**\n| Detail | Value |\n|---|---|\n| Type | Non-Delivery |\n| PO | {poNumber} |\n| Supplier | {supplier} |\n| Invoice | {invoiceId} (blocked) |\n| Reason | Goods not received |\n\nThis will formally notify the supplier and pause payment processing.\n\n**Shall I create the dispute?**",
      options: [
        { label: "Yes, create the dispute", next: "grn_dispute_done" },
        { label: "Let me think about it", next: "grn_not_received" },
      ],
    },
    grn_dispute_done: {
      message: "**Dispute created.**\n\n- Dispute Reference: **DSP-{timestamp}**\n- Supplier has been notified\n- Invoice **{invoiceId}** remains blocked\n- Resolution deadline: **10 business days**\n\nException **{exceptionId}** status: **Under Dispute**. I'll keep you updated on the supplier's response.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "dispute_created",
    },
    grn_reject: {
      message: "I'll **reject the invoice** and return it to the supplier with a note explaining that no goods have been received.\n\n**Proposed Action: Reject Invoice {invoiceId}**\n\nThe supplier will need to re-submit once delivery is completed.\n\n**Confirm rejection?**",
      options: [
        { label: "Yes, reject the invoice", next: "grn_reject_done" },
        { label: "Wait, let me reconsider", next: "grn_not_received" },
      ],
    },
    grn_reject_done: {
      message: "**Invoice rejected and returned to supplier.**\n\n- Rejection notice sent to **{supplier}**\n- Invoice **{invoiceId}** removed from AP queue\n- Exception **{exceptionId}** resolved as **Rejected**\n\nThe supplier can re-submit once goods are delivered.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "invoice_rejected",
    },
    grn_unsure: {
      message: "No worries — here's what I suggest:\n\n1. **Check with your warehouse/receiving team** whether the delivery arrived\n2. **Check the PO delivery date** — it was expected already\n3. I can also **pull up the shipping tracking** if available\n\nWould you like me to send a quick check request to your warehouse team?",
      options: [
        { label: "Yes, ask the warehouse team", next: "grn_warehouse_check" },
        { label: "I'll check myself and come back", next: "grn_comeback" },
      ],
    },
    grn_warehouse_check: {
      message: "**Check request sent to Warehouse Team.**\n\nI've asked them to confirm the delivery status for PO **{poNumber}**. You'll be notified when they respond.\n\nIn the meantime, this exception stays as **Pending Verification**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "warehouse_check",
    },
    grn_comeback: {
      message: "Of course — take your time. This exception will stay in your queue. You can come back anytime and pick up right where you left off.\n\nA reminder: the invoice due date is **{dueDate}**, so try to resolve it before then to avoid late payment fees.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: false,
    },
    grn_quality_issue: {
      message: "I see — there are quality concerns. In that case, I recommend:\n\n1. **Post the GRN with a quality hold** — this records the delivery but blocks payment\n2. **Log the quality issue** so the QA team can inspect\n\nWould you like me to do both?",
      options: [
        { label: "Yes, post GRN with quality hold", next: "grn_quality_hold_done" },
        { label: "I want to reject the goods entirely", next: "grn_dispute" },
      ],
    },
    grn_quality_hold_done: {
      message: "**GRN posted with Quality Hold.**\n\n- GRN Reference: **GR-{timestamp}**\n- Quality inspection request created for QA team\n- Invoice **{invoiceId}** remains blocked until QA clears the hold\n\nException **{exceptionId}** status: **Quality Review**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "grn_quality_hold",
    },
    grn_qty_differ: {
      message: "The quantities don't match — let me help with a partial GRN instead. Could you tell me: **were more or fewer items delivered than ordered?**",
      options: [
        { label: "Fewer items received", next: "grn_partial" },
        { label: "More items received than ordered", next: "grn_over_delivery" },
      ],
    },
    grn_over_delivery: {
      message: "An over-delivery needs buyer approval. I'll flag this for your procurement team to decide whether to accept or return the excess.\n\nIn the meantime, I can post a GRN for the **ordered quantity** and hold the excess.\n\n**Shall I proceed with a GRN for the PO quantity?**",
      options: [
        { label: "Yes, post GRN for PO quantity", next: "grn_done" },
        { label: "Wait for procurement decision", next: "grn_comeback" },
      ],
    },
    grn_review: {
      message: "No problem — take your time to review. The details are:\n\n{poLinesTable}\n\nWhen you're ready, just confirm and I'll create the Goods Receipt immediately.",
      options: [
        { label: "OK, go ahead and create it", next: "grn_done" },
        { label: "I need to check something first", next: "grn_comeback" },
      ],
    },
  },

  price_variance: {
    start: {
      message: "I've detected a **price variance** on invoice **{invoiceId}** from **{supplier}**.\n\n| | PO Amount | Invoice Amount | Variance |\n|---|---|---|---|\n| {poLines[0].description} | €{poLines[0].price} | €{poLines[0].invoicedPrice} | **€{variance}** ({variancePct}%) |\n\nThe variance exceeds the **5% tolerance**. Let me help you resolve this.\n\n**Do you know why the price differs from the PO?**",
      options: [
        { label: "Yes, there was an agreed price change", next: "pv_agreed_change" },
        { label: "No, this looks incorrect", next: "pv_incorrect" },
        { label: "There were additional charges (surcharges, fuel, etc.)", next: "pv_surcharges" },
        { label: "I need to investigate", next: "pv_investigate" },
      ],
    },
    pv_agreed_change: {
      message: "If a price change was agreed with the supplier, I can process this in two ways:\n\n1. **Update the PO** to reflect the new price, then the invoice will match automatically\n2. **Override the variance** with your approval (requires a justification note)\n\n**Which approach would you prefer?**",
      options: [
        { label: "Update the PO price", next: "pv_update_po" },
        { label: "Override with my approval", next: "pv_override" },
      ],
    },
    pv_update_po: {
      message: "I'll update PO **{poNumber}** to reflect the new agreed price of **€{invoicedPrice}**.\n\n**Proposed Action: Amend PO Price**\n| Detail | Value |\n|---|---|\n| PO Line | {poLines[0].description} |\n| Old Price | €{poLines[0].price} |\n| New Price | €{invoicedPrice} |\n| Approval | Required from Procurement Manager |\n\nNote: PO amendments above 5% require Procurement Manager sign-off. I'll route this for approval.\n\n**Shall I submit the amendment request?**",
      options: [
        { label: "Yes, submit for approval", next: "pv_po_amended" },
        { label: "Let me verify the price first", next: "pv_investigate" },
      ],
    },
    pv_po_amended: {
      message: "**PO amendment submitted for approval.**\n\n- Amendment request: **AMR-{timestamp}**\n- Routed to: Procurement Manager\n- Invoice **{invoiceId}** stays on hold until PO is updated\n- Estimated approval time: **1-2 business days**\n\nException **{exceptionId}** status: **Pending PO Amendment**. I'll notify you once it's approved.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "po_amendment",
    },
    pv_override: {
      message: "To override the variance, I need a brief justification. Please select the reason:\n\n1. Price renegotiated after PO creation\n2. Market price adjustment (commodities)\n3. Emergency/spot purchase at different rate\n4. Other",
      options: [
        { label: "Price renegotiated after PO", next: "pv_override_confirm" },
        { label: "Market price adjustment", next: "pv_override_confirm" },
        { label: "Emergency purchase", next: "pv_override_confirm" },
      ],
    },
    pv_override_confirm: {
      message: "**Proposed Action: Approve Price Variance**\n| Detail | Value |\n|---|---|\n| Invoice | {invoiceId} |\n| Variance | €{variance} ({variancePct}%) |\n| Approved by | You ({requestor}) |\n| Justification | Price renegotiated after PO |\n\nThis will unblock the invoice for payment at the invoiced amount.\n\n**Confirm approval?**",
      options: [
        { label: "Yes, approve the variance", next: "pv_override_done" },
        { label: "No, I want to dispute this", next: "pv_incorrect" },
      ],
    },
    pv_override_done: {
      message: "**Price variance approved and invoice unblocked.**\n\n- Approval Reference: **APR-{timestamp}**\n- Invoice **{invoiceId}** moved to payment queue\n- Estimated payment: **next payment run**\n\nException **{exceptionId}** resolved.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "variance_approved",
    },
    pv_surcharges: {
      message: "If the supplier added surcharges not reflected in the PO, the best approach is:\n\n1. **Request a credit note** from the supplier for the extra charges, OR\n2. **Amend the PO** if the surcharges are legitimate and pre-agreed\n\nWere these surcharges communicated and agreed upon beforehand?",
      options: [
        { label: "Yes, they were agreed", next: "pv_update_po" },
        { label: "No, they were not agreed", next: "pv_dispute_surcharge" },
      ],
    },
    pv_dispute_surcharge: {
      message: "I'll raise a dispute with the supplier requesting a **credit note for €{variance}** to remove the unagreed surcharges.\n\n**Proposed Action: Dispute Unagreed Charges**\n\nThe supplier will be asked to either:\n- Issue a credit note for the difference, OR\n- Provide documentation justifying the charges\n\n**Shall I raise the dispute?**",
      options: [
        { label: "Yes, raise the dispute", next: "pv_dispute_done" },
        { label: "Let me talk to the supplier first", next: "pv_investigate" },
      ],
    },
    pv_incorrect: {
      message: "If the price on the invoice is incorrect, I can:\n\n1. **Raise a dispute** — formally request a credit note or corrected invoice from the supplier\n2. **Reject the invoice** — return it to the supplier to reissue at the correct amount\n\n**How would you like to proceed?**",
      options: [
        { label: "Raise a dispute", next: "pv_dispute_done" },
        { label: "Reject the invoice", next: "pv_reject_done" },
      ],
    },
    pv_dispute_done: {
      message: "**Dispute created.**\n\n- Dispute Reference: **DSP-{timestamp}**\n- Type: Price Variance — credit note requested\n- Amount disputed: **€{variance}**\n- Supplier notified via email\n- Resolution deadline: **10 business days**\n\nException **{exceptionId}** status: **Under Dispute**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "dispute_created",
    },
    pv_reject_done: {
      message: "**Invoice rejected and returned to supplier.**\n\n- Supplier asked to reissue at PO price of **€{poLines[0].price}**\n- Original invoice **{invoiceId}** cancelled\n- Exception **{exceptionId}** resolved as **Rejected**",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "invoice_rejected",
    },
    pv_investigate: {
      message: "I'd suggest these steps:\n\n1. **Check your email** for any price change notifications from the supplier\n2. **Contact the buyer** who raised PO **{poNumber}** — they may have agreed a new rate\n3. I can **pull up the PO history** to see if amendments were in progress\n\nWould you like me to send a query to the buyer?",
      options: [
        { label: "Yes, ask the buyer", next: "pv_buyer_query" },
        { label: "I'll investigate myself", next: "pv_comeback" },
      ],
    },
    pv_buyer_query: {
      message: "**Query sent to the PO buyer.**\n\nI've asked them to confirm whether a price change was agreed for PO **{poNumber}**. You'll be notified when they respond.\n\nException status: **Pending Clarification**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "buyer_query",
    },
    pv_comeback: {
      message: "No problem. This exception stays in your queue. Remember, the invoice due date is **{dueDate}**.\n\nCome back anytime — I'll have all the context ready for you.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: false,
    },
  },

  quantity_mismatch: {
    start: {
      message: "There's a **quantity mismatch** on invoice **{invoiceId}** from **{supplier}**.\n\n| Item | PO Qty | GRN (Received) | Invoiced | Difference |\n|---|---|---|---|---|\n| {poLines[0].description} | {poLines[0].qty} | {poLines[0].receivedQty} | {poLines[0].qty} | **{qtyDiff} units** |\n\nThe supplier invoiced for **{poLines[0].qty} units**, but only **{poLines[0].receivedQty} units** were received.\n\n**Is the GRN quantity of {poLines[0].receivedQty} units correct?**",
      options: [
        { label: "Yes, we only received that amount", next: "qm_confirmed_short" },
        { label: "No, we actually received more (GRN is wrong)", next: "qm_grn_wrong" },
        { label: "I need to verify with the warehouse", next: "qm_verify" },
      ],
    },
    qm_confirmed_short: {
      message: "Confirmed — you received fewer units than invoiced. I can:\n\n1. **Request a credit note** from the supplier for the {qtyDiff} undelivered units (€{qtyDiffValue})\n2. **Create a dispute** if the supplier claims everything was shipped\n3. **Hold the invoice** pending delivery of remaining units\n\n**What's the best course of action?**",
      options: [
        { label: "Request credit note for the difference", next: "qm_credit_note" },
        { label: "Hold invoice — remaining units coming", next: "qm_hold" },
        { label: "Raise a dispute", next: "qm_dispute" },
      ],
    },
    qm_credit_note: {
      message: "**Proposed Action: Request Credit Note**\n| Detail | Value |\n|---|---|\n| Supplier | {supplier} |\n| Short-delivered | {qtyDiff} units |\n| Credit amount | €{qtyDiffValue} |\n| Original Invoice | {invoiceId} |\n\nI'll email the supplier requesting a credit note. Once received, the original invoice can be adjusted and processed.\n\n**Shall I send the request?**",
      options: [
        { label: "Yes, request the credit note", next: "qm_credit_done" },
        { label: "Let me talk to the supplier myself", next: "qm_comeback" },
      ],
    },
    qm_credit_done: {
      message: "**Credit note request sent to {supplier}.**\n\n- Request Reference: **CNR-{timestamp}**\n- Amount: €{qtyDiffValue} for {qtyDiff} units\n- Follow-up reminder: **5 business days**\n- Invoice **{invoiceId}** on hold pending credit note\n\nException **{exceptionId}** status: **Credit Note Pending**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "credit_note_requested",
    },
    qm_hold: {
      message: "I'll hold the invoice pending delivery of the remaining **{qtyDiff} units**.\n\n- Invoice **{invoiceId}** status: **On Hold — Partial Delivery**\n- Reminder set for **7 business days** to check if remaining goods arrived\n- Supplier notified of pending delivery\n\nException **{exceptionId}** status: **Awaiting Delivery**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "invoice_held",
    },
    qm_dispute: {
      message: "**Dispute created for quantity mismatch.**\n\n- Dispute Reference: **DSP-{timestamp}**\n- Issue: {qtyDiff} units invoiced but not received\n- Value: €{qtyDiffValue}\n- Supplier notified — required to provide proof of delivery\n- Resolution deadline: **10 business days**\n\nException **{exceptionId}** status: **Under Dispute**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "dispute_created",
    },
    qm_grn_wrong: {
      message: "If more units were received than recorded, the GRN needs to be corrected. I can:\n\n1. **Amend the Goods Receipt** to reflect the actual received quantity\n2. This will align the GRN with the invoice and resolve the mismatch\n\n**How many units were actually received?**\n\nFor this demo, I'll assume all **{poLines[0].qty} units** were received.",
      options: [
        { label: "Correct — all units were received", next: "qm_grn_corrected" },
        { label: "It's somewhere in between", next: "qm_verify" },
      ],
    },
    qm_grn_corrected: {
      message: "**GRN corrected to {poLines[0].qty} units.**\n\n- GRN amendment: **GRA-{timestamp}**\n- Invoice **{invoiceId}** now matches — 3-way match passed\n- Moved to payment queue\n\nException **{exceptionId}** resolved.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "grn_corrected",
    },
    qm_verify: {
      message: "I'll send a verification request to the warehouse team to confirm the exact quantity received for PO **{poNumber}**.\n\n- Request sent to: **Warehouse Team**\n- Expected response: **1 business day**\n\nOnce confirmed, I'll guide you through the next steps.\n\nException status: **Pending Verification**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "warehouse_verify",
    },
    qm_comeback: {
      message: "Sure — come back once you've spoken with the supplier. Invoice due date is **{dueDate}**.\n\nThis exception stays in your queue and I'll have the full context ready when you return.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: false,
    },
  },

  quality_issue: {
    start: {
      message: "Invoice **{invoiceId}** from **{supplier}** is blocked due to a **quality hold**.\n\n| Item | Received | Passed QC | Failed QC |\n|---|---|---|---|\n| {poLines[0].description} | {poLines[0].receivedQty} | {poLines[0].passedQC} | **{poLines[0].failedQC}** |\n\n**{poLines[0].failedQC} units** failed incoming quality inspection.\n\n**What happened with the failed units? Have they been assessed?**",
      options: [
        { label: "They can be used — minor defects accepted", next: "qi_accept" },
        { label: "They must be returned to supplier", next: "qi_return" },
        { label: "Supplier is sending replacements", next: "qi_replacement" },
        { label: "QA is still investigating", next: "qi_pending" },
      ],
    },
    qi_accept: {
      message: "If the defects are minor and acceptable, I can:\n\n1. **Release the quality hold** on all {poLines[0].receivedQty} units\n2. **Unblock the invoice** for full payment\n3. Log a **quality note** for future reference\n\n**Shall I release the hold and process the full invoice?**",
      options: [
        { label: "Yes, release hold and pay in full", next: "qi_accept_done" },
        { label: "Release but request a small discount", next: "qi_discount" },
      ],
    },
    qi_accept_done: {
      message: "**Quality hold released.**\n\n- All {poLines[0].receivedQty} units accepted\n- Invoice **{invoiceId}** unblocked — moved to payment queue\n- Quality note logged for supplier performance tracking\n\nException **{exceptionId}** resolved.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "quality_released",
    },
    qi_discount: {
      message: "I'll send a **discount request** to the supplier for the quality issues.\n\n**Proposed Action: Request Quality Discount**\n- Suggested discount: 10% on failed units ({poLines[0].failedQC} × €{poLines[0].price} × 10% = €{discountAmount})\n- Supplier asked to issue credit note\n\nIn the meantime, I'll release the hold so goods can be used.\n\n**Proceed?**",
      options: [
        { label: "Yes, request discount and release hold", next: "qi_discount_done" },
        { label: "Adjust the discount percentage", next: "qi_accept_done" },
      ],
    },
    qi_discount_done: {
      message: "**Quality hold released & discount requested.**\n\n- Hold released on all units\n- Credit note request sent to **{supplier}**: €{discountAmount}\n- Invoice processed at full amount, credit to be applied separately\n\nException **{exceptionId}** status: **Credit Note Pending**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "discount_requested",
    },
    qi_return: {
      message: "I'll initiate a **return to supplier** for the {poLines[0].failedQC} defective units.\n\n**Proposed Actions:**\n1. Create a **Return Delivery** for {poLines[0].failedQC} units\n2. Request a **credit note** for €{returnValue}\n3. **Partial payment** — process invoice for {poLines[0].passedQC} good units only (€{partialAmount})\n\n**Shall I proceed with all three actions?**",
      options: [
        { label: "Yes, process the return", next: "qi_return_done" },
        { label: "Wait for supplier to agree first", next: "qi_pending" },
      ],
    },
    qi_return_done: {
      message: "**Return initiated.**\n\n- Return Delivery: **RD-{timestamp}**\n- {poLines[0].failedQC} units to be shipped back to {supplier}\n- Credit note requested: €{returnValue}\n- Partial payment approved: €{partialAmount} for {poLines[0].passedQC} units\n\nException **{exceptionId}** status: **Return In Progress**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "return_created",
    },
    qi_replacement: {
      message: "If replacements are on the way, I'll:\n\n1. **Hold the invoice** until replacements arrive and pass QC\n2. Set a **follow-up reminder** for the expected delivery\n\n**When are the replacements expected to arrive?**",
      options: [
        { label: "Within this week", next: "qi_replacement_hold" },
        { label: "Next week", next: "qi_replacement_hold" },
        { label: "Not sure yet", next: "qi_replacement_hold" },
      ],
    },
    qi_replacement_hold: {
      message: "**Invoice held pending replacement delivery.**\n\n- Invoice **{invoiceId}** remains on hold\n- Reminder set for **5 business days**\n- Supplier confirmation logged\n\nOnce the replacements arrive and pass QC, I'll guide you through releasing the payment.\n\nException **{exceptionId}** status: **Awaiting Replacements**.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "awaiting_replacement",
    },
    qi_pending: {
      message: "I'll keep this exception in **Quality Review** status. Once QA completes their assessment, come back and I'll help you with the next steps.\n\n- Reminder set for **3 business days**\n- QA team notified to prioritize this inspection\n\nThe invoice due date is **{dueDate}** — aim to resolve before then.",
      options: [
        { label: "Show me my other exceptions", next: "__back_to_list" },
        { label: "That's all, thanks!", next: "__close" },
      ],
      isResolution: true,
      action: "qa_pending",
    },
  },
};

// Helper to fill template variables
function fillTemplate(template, exc) {
  let text = template;
  text = text.replace(/\{poNumber\}/g, exc.poNumber || "N/A");
  text = text.replace(/\{supplier\}/g, exc.supplier);
  text = text.replace(/\{invoiceId\}/g, exc.invoiceId);
  text = text.replace(/\{exceptionId\}/g, exc.id);
  text = text.replace(/\{amount\}/g, exc.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 }));
  text = text.replace(/\{requestor\}/g, exc.requestor);
  text = text.replace(/\{dueDate\}/g, exc.dueDate);
  text = text.replace(/\{timestamp\}/g, Date.now().toString().slice(-6));

  // Price variance specific
  if (exc.type === "price_variance" && exc.poLines[0]) {
    const variance = exc.poLines[0].invoicedPrice - exc.poLines[0].price;
    const variancePct = ((variance / exc.poLines[0].price) * 100).toFixed(1);
    text = text.replace(/\{variance\}/g, variance.toLocaleString("de-DE", { minimumFractionDigits: 2 }));
    text = text.replace(/\{variancePct\}/g, variancePct);
    text = text.replace(/\{invoicedPrice\}/g, exc.poLines[0].invoicedPrice.toLocaleString("de-DE", { minimumFractionDigits: 2 }));
  }

  // Quantity mismatch specific
  if (exc.type === "quantity_mismatch" && exc.poLines[0]) {
    const diff = exc.poLines[0].qty - exc.poLines[0].receivedQty;
    text = text.replace(/\{qtyDiff\}/g, diff);
    text = text.replace(/\{qtyDiffValue\}/g, (diff * exc.poLines[0].price).toLocaleString("de-DE", { minimumFractionDigits: 2 }));
  }

  // Quality issue specific
  if (exc.type === "quality_issue" && exc.poLines[0]) {
    const line = exc.poLines[0];
    text = text.replace(/\{returnValue\}/g, (line.failedQC * line.price).toLocaleString("de-DE", { minimumFractionDigits: 2 }));
    text = text.replace(/\{partialAmount\}/g, (line.passedQC * line.price).toLocaleString("de-DE", { minimumFractionDigits: 2 }));
    text = text.replace(/\{discountAmount\}/g, (line.failedQC * line.price * 0.1).toLocaleString("de-DE", { minimumFractionDigits: 2 }));
  }

  // PO lines in template references
  if (exc.poLines[0]) {
    text = text.replace(/\{poLines\[0\]\.description\}/g, exc.poLines[0].description);
    text = text.replace(/\{poLines\[0\]\.qty\}/g, exc.poLines[0].qty);
    text = text.replace(/\{poLines\[0\]\.price\}/g, exc.poLines[0].price?.toLocaleString("de-DE", { minimumFractionDigits: 2 }));
    text = text.replace(/\{poLines\[0\]\.receivedQty\}/g, exc.poLines[0].receivedQty || 0);
    text = text.replace(/\{poLines\[0\]\.receivedQty\}/g, exc.poLines[0].receivedQty || 0);
    text = text.replace(/\{poLines\[0\]\.invoicedPrice\}/g, exc.poLines[0].invoicedPrice?.toLocaleString("de-DE", { minimumFractionDigits: 2 }) || "");
    text = text.replace(/\{poLines\[0\]\.passedQC\}/g, exc.poLines[0].passedQC || 0);
    text = text.replace(/\{poLines\[0\]\.failedQC\}/g, exc.poLines[0].failedQC || 0);
  }

  // PO lines table
  if (text.includes("{poLinesTable}")) {
    let table = "| Line | Description | Qty | Unit | Price |\n|---|---|---|---|---|\n";
    exc.poLines.forEach((l, i) => {
      table += `| ${i + 1} | ${l.description} | ${l.qty} | ${l.unit} | €${l.price.toLocaleString("de-DE", { minimumFractionDigits: 2 })} |\n`;
    });
    text = text.replace(/\{poLinesTable\}/g, table);
  }

  return text;
}
