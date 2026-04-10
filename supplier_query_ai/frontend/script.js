// ============================================================
// Supplier Query AI — Frontend Logic
// ============================================================

let currentRole = "supplier"; // "supplier" or "internal"

// ---------- Initialization ----------
document.addEventListener("DOMContentLoaded", () => {
  renderSidebar();
  renderSuggestedPrompts();
  addWelcomeMessage();

  // Input handling
  const input = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  sendBtn.addEventListener("click", handleSend);

  // Role switch
  document.querySelectorAll(".role-btn").forEach(btn => {
    btn.addEventListener("click", () => switchRole(btn.dataset.role));
  });
});

// ---------- Role Switching ----------
function switchRole(role) {
  currentRole = role;
  document.querySelectorAll(".role-btn").forEach(b => b.classList.toggle("active", b.dataset.role === role));

  // Update sidebar visibility for internal-only features
  document.querySelectorAll("[data-internal-only]").forEach(el => {
    el.style.display = role === "internal" ? "" : "none";
  });

  // Update chat header
  const headerInfo = document.querySelector(".chat-header-info");
  if (role === "supplier") {
    headerInfo.querySelector("h2").textContent = "AP Query Assistant";
    headerInfo.querySelector("p").textContent = "Online — Avg. response: instant";
  } else {
    headerInfo.querySelector("h2").textContent = "AP Workbench Assistant";
    headerInfo.querySelector("p").textContent = "Online — Internal Mode";
  }

  // Clear chat and show new welcome
  clearChat();
  renderSuggestedPrompts();
  addWelcomeMessage();
}

// ---------- Message Handling ----------
function handleSend() {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  appendMessage("user", text);
  input.value = "";
  input.style.height = "auto";

  // Remove suggested prompts after first message
  const sp = document.querySelector(".suggested-prompts");
  if (sp) sp.style.display = "none";

  // Show typing indicator
  showTyping();

  // Simulate AI "thinking" delay
  const delay = 400 + Math.random() * 800;
  setTimeout(() => {
    hideTyping();

    // Check for escalation request
    if (text.toLowerCase().match(/(connect|agent|human|escalat|speak.*someone|transfer)/)) {
      const invMatch = text.match(/INV-[\d-]+/i);
      const response = escalateToAgent(invMatch ? invMatch[0] : null, currentRole);
      appendMessage("ai", response.text);
    } else {
      const response = generateAIResponse(text, currentRole);
      appendMessage("ai", response.text);
    }

    scrollToBottom();
  }, delay);
}

function appendMessage(sender, text) {
  const container = document.getElementById("chatMessages");

  const msgDiv = document.createElement("div");
  msgDiv.className = `message ${sender}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.innerHTML = sender === "ai"
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 014 4v1a1 1 0 01-1 1H9a1 1 0 01-1-1V6a4 4 0 014-4z"/><path d="M5 12h14M8 16l-3 4M16 16l3 4M12 12v4"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.innerHTML = renderMarkdown(text);

  msgDiv.appendChild(avatar);
  msgDiv.appendChild(bubble);
  container.appendChild(msgDiv);

  scrollToBottom();
}

function showTyping() {
  const container = document.getElementById("chatMessages");
  const typing = document.createElement("div");
  typing.className = "message ai";
  typing.id = "typingIndicator";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 014 4v1a1 1 0 01-1 1H9a1 1 0 01-1-1V6a4 4 0 014-4z"/><path d="M5 12h14M8 16l-3 4M16 16l3 4M12 12v4"/></svg>';

  const bubble = document.createElement("div");
  bubble.className = "message-bubble typing-indicator";
  bubble.innerHTML = "<span></span><span></span><span></span>";

  typing.appendChild(avatar);
  typing.appendChild(bubble);
  container.appendChild(typing);
  scrollToBottom();
}

function hideTyping() {
  const el = document.getElementById("typingIndicator");
  if (el) el.remove();
}

function clearChat() {
  document.getElementById("chatMessages").innerHTML = "";
}

function scrollToBottom() {
  const el = document.getElementById("chatMessages");
  el.scrollTop = el.scrollHeight;
}

// ---------- Welcome Message ----------
function addWelcomeMessage() {
  const greeting = generateAIResponse("hello", currentRole);
  appendMessage("ai", greeting.text);
}

// ---------- Suggested Prompts ----------
function renderSuggestedPrompts() {
  const container = document.querySelector(".suggested-prompts");
  container.innerHTML = "";
  container.style.display = "flex";

  const prompts = currentRole === "supplier"
    ? [
        "Status of INV-2025-0087?",
        "When will PO-45102 be paid?",
        "Show my blocked invoices",
        "Connect me to an agent",
      ]
    : [
        "Show me a summary",
        "Which invoices need action?",
        "Status of INV-2025-0103",
        "All blocked invoices",
        "EuroPack invoices",
      ];

  prompts.forEach(p => {
    const btn = document.createElement("button");
    btn.className = "suggested-prompt";
    btn.textContent = p;
    btn.addEventListener("click", () => {
      document.getElementById("chatInput").value = p;
      handleSend();
    });
    container.appendChild(btn);
  });
}

// ---------- Sidebar ----------
function renderSidebar() {
  // KPI values
  document.getElementById("kpiTotal").textContent = KPI_DATA.totalInvoices;
  document.getElementById("kpiPosted").textContent = KPI_DATA.posted;
  document.getElementById("kpiBlocked").textContent = KPI_DATA.blocked;
  document.getElementById("kpiPending").textContent = KPI_DATA.pending;

  // AI deflection
  document.getElementById("deflectionRate").textContent = KPI_DATA.aiDeflectionRate + "%";

  // Invoice list
  const listContainer = document.getElementById("invoiceList");
  listContainer.innerHTML = "";

  INVOICES.forEach(inv => {
    const cfg = STATUS_CONFIG[inv.status];
    const item = document.createElement("div");
    item.className = "invoice-item";
    item.innerHTML = `
      <span class="status-dot" style="background:${cfg.color}"></span>
      <div class="invoice-item-info">
        <div class="invoice-item-id">${inv.id}</div>
        <div class="invoice-item-supplier">${inv.supplierName}</div>
      </div>
      <div class="invoice-item-amount">€${inv.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 })}</div>
    `;
    item.addEventListener("click", () => {
      document.getElementById("chatInput").value = `Status of ${inv.id}`;
      handleSend();
    });
    listContainer.appendChild(item);
  });
}

// ---------- Simple Markdown Renderer ----------
function renderMarkdown(text) {
  // Escape HTML
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Tables
  html = html.replace(/^\|(.+)\|\s*\n\|[-| ]+\|\s*\n((?:\|.+\|\s*\n?)*)/gm, (match, headerRow, bodyRows) => {
    const headers = headerRow.split("|").map(h => h.trim()).filter(Boolean);
    const rows = bodyRows.trim().split("\n").map(row =>
      row.split("|").map(c => c.trim()).filter(Boolean)
    );
    let table = "<table><thead><tr>" + headers.map(h => `<th>${h}</th>`).join("") + "</tr></thead><tbody>";
    rows.forEach(r => {
      table += "<tr>" + r.map(c => `<td>${c}</td>`).join("") + "</tr>";
    });
    table += "</tbody></table>";
    return table;
  });

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Italic
  html = html.replace(/_(.+?)_/g, "<em>$1</em>");
  // List items
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");
  // Fix nested uls
  html = html.replace(/<\/ul>\s*<ul>/g, "");
  // Paragraphs (double newline)
  html = html.replace(/\n\n/g, "</p><p>");
  // Single newlines to <br> (but not inside tables/lists)
  html = html.replace(/\n/g, "<br>");
  // Wrap
  html = "<p>" + html + "</p>";
  // Clean empty paragraphs
  html = html.replace(/<p>\s*<\/p>/g, "");

  return html;
}
