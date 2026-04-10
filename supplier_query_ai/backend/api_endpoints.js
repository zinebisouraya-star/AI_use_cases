// ============================================================
// Simulated API / AI Response Engine
// ============================================================

/**
 * Searches invoices based on user query. Supports lookup by:
 * - Invoice number (INV-*)
 * - PO number (PO-*)
 * - Supplier name
 * - Status keyword
 */
function searchInvoices(query) {
  const q = query.trim().toLowerCase();

  // Direct invoice number lookup
  const invMatch = q.match(/inv[\s-]*\d{4}[\s-]*\d{2,4}/i);
  if (invMatch) {
    const normalized = invMatch[0].replace(/\s+/g, "-").toUpperCase();
    // Try to match flexibly
    const results = INVOICES.filter(inv =>
      inv.id.replace(/-/g, "").includes(normalized.replace(/-/g, ""))
    );
    if (results.length === 0) {
      // Try even more loosely — just the trailing digits
      const digits = normalized.replace(/\D/g, "");
      return INVOICES.filter(inv => inv.id.replace(/\D/g, "").includes(digits));
    }
    return results;
  }

  // PO number lookup
  const poMatch = q.match(/po[\s-]*\d{4,6}/i);
  if (poMatch) {
    const poNum = poMatch[0].replace(/\s+/g, "-").toUpperCase();
    return INVOICES.filter(inv => inv.poNumber && inv.poNumber.replace(/-/g, "").includes(poNum.replace(/-/g, "")));
  }

  // Supplier name search
  const supplierHit = SUPPLIERS.find(s => q.includes(s.name.toLowerCase()) || s.name.toLowerCase().split(" ").some(w => w.length > 3 && q.includes(w)));
  if (supplierHit) {
    return INVOICES.filter(inv => inv.supplierId === supplierHit.id);
  }

  // Status-based search
  const statusKeywords = {
    posted: ["posted", "paid", "cleared", "completed"],
    blocked: ["blocked", "block", "stuck", "hold", "on hold"],
    pending_grn: ["grn", "goods receipt", "delivery", "warehouse"],
    pending_approval: ["approval", "approve", "pending approval", "manager"],
    in_review: ["review", "duplicate", "investigating"],
    received: ["received", "queued", "new", "inbox"],
  };

  for (const [status, keywords] of Object.entries(statusKeywords)) {
    if (keywords.some(kw => q.includes(kw))) {
      return INVOICES.filter(inv => inv.status === status);
    }
  }

  return [];
}

/**
 * Generates an AI-style response based on the user role and query.
 */
function generateAIResponse(query, userRole) {
  const q = query.trim().toLowerCase();

  // Greeting handling
  if (q.match(/^(hi|hello|hey|good morning|good afternoon)/)) {
    if (userRole === "supplier") {
      return {
        text: "Hello! Welcome to the Supplier Query Portal. I can help you check the status of your invoices, find payment information, or answer questions about the AP process.\n\nYou can ask me things like:\n- \"What is the status of INV-2025-0087?\"\n- \"Do you have any blocked invoices for my company?\"\n- \"When will PO-45102 be paid?\"\n\nHow can I assist you today?",
        invoices: [],
        type: "greeting",
      };
    } else {
      return {
        text: "Hello! I'm your AP Assistant. I can help you look up invoice statuses, identify blocked items, check on pending approvals, and provide workload summaries.\n\nTry asking:\n- \"Show me all blocked invoices\"\n- \"What's the status of INV-2025-0103?\"\n- \"Give me a summary of pending items\"\n- \"Which invoices need action?\"\n\nWhat would you like to know?",
        invoices: [],
        type: "greeting",
      };
    }
  }

  // Summary / overview requests (internal only makes full sense, but show for both)
  if (q.match(/(summary|overview|dashboard|how many|workload|all invoices|show all)/)) {
    const blocked = INVOICES.filter(i => i.status === "blocked");
    const pending = INVOICES.filter(i => ["pending_grn", "pending_approval", "in_review", "received"].includes(i.status));
    const posted = INVOICES.filter(i => i.status === "posted");

    let text = `Here's the current AP overview:\n\n`;
    text += `**Total invoices in system:** ${INVOICES.length}\n`;
    text += `- **Posted/Cleared:** ${posted.length}\n`;
    text += `- **Blocked:** ${blocked.length}\n`;
    text += `- **Pending action:** ${pending.length}\n\n`;
    text += `**Total value:** €${KPI_DATA.totalValue.toLocaleString("de-DE", { minimumFractionDigits: 2 })}\n\n`;

    if (blocked.length > 0) {
      text += `**Blocked invoices requiring attention:**\n`;
      blocked.forEach(inv => {
        text += `- ${inv.id} (${inv.supplierName}) — ${inv.blockReason?.replace("_", " ") || "blocked"}\n`;
      });
    }

    return { text, invoices: INVOICES, type: "summary" };
  }

  // "Need action" / "urgent" queries
  if (q.match(/(action|urgent|attention|escalat|overdue|follow.?up)/)) {
    const actionable = INVOICES.filter(i => ["blocked", "pending_grn", "pending_approval", "in_review"].includes(i.status));
    let text = `There are **${actionable.length} invoices** requiring action:\n\n`;
    actionable.forEach(inv => {
      const cfg = STATUS_CONFIG[inv.status];
      text += `- **${inv.id}** (${inv.supplierName}): ${cfg.label}`;
      if (inv.assignedTo) text += ` — assigned to ${inv.assignedTo}`;
      text += `\n`;
    });
    text += `\nWould you like me to provide details on any of these?`;
    return { text, invoices: actionable, type: "action_items" };
  }

  // Payment-related queries
  if (q.match(/(when.*(pay|paid)|payment.*(date|status|schedule)|pay.*run)/)) {
    const results = searchInvoices(query);
    if (results.length > 0) {
      let text = "";
      results.forEach(inv => {
        if (inv.paymentDate) {
          text += `**${inv.id}** was paid on **${inv.paymentDate}** (Ref: ${inv.paymentRef}).\n`;
        } else if (inv.status === "posted") {
          text += `**${inv.id}** is posted and scheduled for the next payment run. ${inv.statusDetail}\n`;
        } else {
          text += `**${inv.id}** is currently **${STATUS_CONFIG[inv.status].label}** and not yet cleared for payment.\n`;
          text += `Reason: ${inv.statusDetail}\n`;
          if (inv.assignedTo) text += `Assigned to: ${inv.assignedTo}\n`;
        }
        text += "\n";
      });
      return { text, invoices: results, type: "payment_info" };
    }
  }

  // General invoice/PO lookup
  const results = searchInvoices(query);
  if (results.length > 0) {
    let text = "";
    if (results.length === 1) {
      const inv = results[0];
      const cfg = STATUS_CONFIG[inv.status];
      text = `Here are the details for **${inv.id}**:\n\n`;
      text += `| Field | Value |\n|---|---|\n`;
      text += `| **Supplier** | ${inv.supplierName} |\n`;
      text += `| **PO Number** | ${inv.poNumber || "N/A"} |\n`;
      text += `| **Amount** | €${inv.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 })} |\n`;
      text += `| **Invoice Date** | ${inv.invoiceDate} |\n`;
      text += `| **Due Date** | ${inv.dueDate} |\n`;
      text += `| **Status** | ${cfg.label} |\n`;
      if (inv.paymentDate) text += `| **Payment Date** | ${inv.paymentDate} |\n`;
      if (inv.assignedTo) text += `| **Assigned To** | ${inv.assignedTo} |\n`;
      text += `\n**Status Detail:** ${inv.statusDetail}`;

      if (inv.notes.length > 0 && userRole === "internal") {
        text += `\n\n**Activity Log:**\n`;
        inv.notes.forEach(n => {
          text += `- _${n.date}_ (${n.author}): ${n.text}\n`;
        });
      }

      if (inv.status === "blocked" && userRole === "supplier") {
        text += `\n\n_This invoice is currently blocked. Our AP team is working on resolving it. If you have supporting documentation, please reply with the details and I'll route them to the assigned analyst._`;
      }
    } else {
      text = `I found **${results.length} invoices** matching your query:\n\n`;
      results.forEach(inv => {
        const cfg = STATUS_CONFIG[inv.status];
        text += `- **${inv.id}** | ${inv.supplierName} | €${inv.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 })} | ${cfg.label}\n`;
      });
      text += `\nWould you like details on any specific invoice?`;
    }
    return { text, invoices: results, type: "lookup" };
  }

  // Fallback — help message
  if (userRole === "supplier") {
    return {
      text: "I wasn't able to find a match for that query. Here's what I can help with:\n\n- **Invoice status** — provide an invoice number (e.g., INV-2025-0087)\n- **PO lookup** — provide a PO number (e.g., PO-45102)\n- **Payment info** — ask \"When will [invoice] be paid?\"\n\nIf your query requires human assistance, I can connect you with our AP team. Just say **\"connect me to an agent\"**.",
      invoices: [],
      type: "fallback",
    };
  } else {
    return {
      text: "I couldn't find matching records. Try searching by:\n\n- **Invoice number** (INV-2025-XXXX)\n- **PO number** (PO-XXXXX)\n- **Supplier name** (e.g., \"Acme\")\n- **Status** (e.g., \"blocked\", \"pending approval\")\n- **Overview** (e.g., \"show me a summary\")\n\nOr ask about **items needing action** for a prioritized list.",
      invoices: [],
      type: "fallback",
    };
  }
}

/**
 * Simulates escalation to a human agent.
 */
function escalateToAgent(invoiceId, userRole) {
  return {
    text: `Your query${invoiceId ? ` regarding **${invoiceId}**` : ""} has been escalated to an AP specialist. You'll receive a response within **4 business hours**.\n\nReference ticket: **TKT-${Date.now().toString().slice(-6)}**\n\n_In the meantime, feel free to ask me about other invoices._`,
    type: "escalation",
  };
}
