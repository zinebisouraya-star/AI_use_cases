// ============================================================
// Exception Handling AI — Application Logic
// ============================================================

let activeException = null;
let currentNode = null;
let resolvedExceptions = new Set();
let currentFilter = "all";
let stepsCompleted = 0;

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  renderExceptionList();
  setupFilters();
  setupComparison();
});

// ---------- Exception List ----------
function renderExceptionList() {
  const container = document.getElementById("exceptionList");
  container.innerHTML = "";

  const filtered = currentFilter === "all"
    ? EXCEPTIONS
    : EXCEPTIONS.filter(e => e.type === currentFilter);

  filtered.forEach(exc => {
    const isResolved = resolvedExceptions.has(exc.id);
    const sev = isResolved ? "resolved" : exc.severity;
    const card = document.createElement("div");
    card.className = `exception-card${activeException?.id === exc.id ? " active" : ""}${isResolved ? " resolved" : ""}`;
    card.dataset.id = exc.id;

    const daysClass = exc.daysOpen > 10 ? "overdue" : exc.daysOpen > 5 ? "urgent" : "normal";
    const daysLabel = exc.daysOpen > 10 ? `${exc.daysOpen}d overdue` : `${exc.daysOpen}d open`;

    card.innerHTML = `
      <div class="exc-card-top">
        <span class="exc-card-id">${exc.id}</span>
        <span class="exc-badge ${sev}">${isResolved ? "Resolved" : SEVERITY_CONFIG[exc.severity].label}</span>
      </div>
      <div class="exc-card-type">${TYPE_CONFIG[exc.type].label}</div>
      <div class="exc-card-supplier">${exc.supplier} — ${exc.invoiceId}</div>
      <div class="exc-card-bottom">
        <span class="exc-card-amount">€${exc.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 })}</span>
        <span class="days-badge ${daysClass}">${isResolved ? "Closed" : daysLabel}</span>
      </div>
    `;

    card.addEventListener("click", () => startConversation(exc));
    container.appendChild(card);
  });

  // Update stat counts
  const critical = EXCEPTIONS.filter(e => e.severity === "critical" && !resolvedExceptions.has(e.id)).length;
  const high = EXCEPTIONS.filter(e => e.severity === "high" && !resolvedExceptions.has(e.id)).length;
  const medium = EXCEPTIONS.filter(e => e.severity === "medium" && !resolvedExceptions.has(e.id)).length;
  document.getElementById("statCritical").textContent = critical;
  document.getElementById("statHigh").textContent = high;
  document.getElementById("statMedium").textContent = medium;
}

function setupFilters() {
  document.querySelectorAll(".filter-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      currentFilter = tab.dataset.filter;
      document.querySelectorAll(".filter-tab").forEach(t => t.classList.toggle("active", t === tab));
      renderExceptionList();
    });
  });
}

// ---------- Start Conversation ----------
function startConversation(exc) {
  activeException = exc;
  stepsCompleted = 0;
  renderExceptionList();

  const panel = document.getElementById("conversationPanel");
  const tree = DECISION_TREES[exc.type];
  if (!tree) return;

  // Show conversation UI
  panel.innerHTML = "";

  // Header
  const header = document.createElement("div");
  header.className = "conv-header";
  header.innerHTML = `
    <div class="conv-header-left">
      <span class="conv-exc-badge" style="background:${TYPE_CONFIG[exc.type].color}15; color:${TYPE_CONFIG[exc.type].color};">${TYPE_CONFIG[exc.type].label}</span>
      <div class="conv-header-info">
        <h3>${exc.id} — ${exc.invoiceId}</h3>
        <p>${exc.supplier} | PO: ${exc.poNumber} | €${exc.amount.toLocaleString("de-DE", { minimumFractionDigits: 2 })}</p>
      </div>
    </div>
  `;
  panel.appendChild(header);

  // Progress tracker
  const progress = document.createElement("div");
  progress.className = "progress-tracker";
  progress.id = "progressTracker";
  progress.innerHTML = `
    <div class="progress-step active" data-step="1">
      <span class="progress-dot"></span>
      <span>Identify</span>
    </div>
    <div class="progress-line"></div>
    <div class="progress-step" data-step="2">
      <span class="progress-dot"></span>
      <span>Investigate</span>
    </div>
    <div class="progress-line"></div>
    <div class="progress-step" data-step="3">
      <span class="progress-dot"></span>
      <span>Decide</span>
    </div>
    <div class="progress-line"></div>
    <div class="progress-step" data-step="4">
      <span class="progress-dot"></span>
      <span>Resolve</span>
    </div>
  `;
  panel.appendChild(progress);

  // Messages container
  const messages = document.createElement("div");
  messages.className = "conv-messages";
  messages.id = "convMessages";
  panel.appendChild(messages);

  // Start conversation
  currentNode = "start";
  showNode(tree.start, exc);
}

// ---------- Show Decision Node ----------
function showNode(node, exc) {
  const container = document.getElementById("convMessages");
  const text = fillTemplate(node.message, exc);

  // Show typing first
  showTyping(container);

  const delay = 500 + Math.random() * 600;
  setTimeout(() => {
    removeTyping(container);

    // AI message
    const msgDiv = document.createElement("div");
    msgDiv.className = "message ai";

    const avatar = document.createElement("div");
    avatar.className = "msg-avatar";
    avatar.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 014 4v1a1 1 0 01-1 1H9a1 1 0 01-1-1V6a4 4 0 014-4z"/><path d="M5 12h14M8 16l-3 4M16 16l3 4M12 12v4"/></svg>`;

    const content = document.createElement("div");
    content.className = "msg-content";

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = renderMarkdown(text);
    content.appendChild(bubble);

    // Action banner for resolution nodes
    if (node.isResolution && node.action) {
      const banner = document.createElement("div");
      banner.className = "action-banner";
      banner.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>
        <span><strong>Action executed successfully.</strong> The system has been updated.</span>
      `;
      content.appendChild(banner);

      // Mark resolved
      resolvedExceptions.add(exc.id);
      updateProgress(4);
      setTimeout(() => renderExceptionList(), 300);
    }

    // Option buttons
    if (node.options) {
      const optionsDiv = document.createElement("div");
      optionsDiv.className = "msg-options";

      node.options.forEach(opt => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        btn.innerHTML = `<span class="option-icon"></span> ${opt.label}`;
        btn.addEventListener("click", () => handleOption(opt, exc, optionsDiv));
        optionsDiv.appendChild(btn);
      });

      content.appendChild(optionsDiv);
    }

    msgDiv.appendChild(avatar);
    msgDiv.appendChild(content);
    container.appendChild(msgDiv);
    scrollToBottom(container);
  }, delay);
}

// ---------- Handle Option Click ----------
function handleOption(opt, exc, optionsContainer) {
  // Disable all options
  optionsContainer.querySelectorAll(".option-btn").forEach(b => {
    b.disabled = true;
    b.style.pointerEvents = "none";
    b.style.opacity = "0.4";
  });

  // Show user choice
  const container = document.getElementById("convMessages");
  const choiceDiv = document.createElement("div");
  choiceDiv.className = "user-choice";
  choiceDiv.innerHTML = `<div class="choice-bubble">${opt.label}</div>`;
  container.appendChild(choiceDiv);
  scrollToBottom(container);

  // Update progress
  stepsCompleted++;
  updateProgress(Math.min(stepsCompleted + 1, 3));

  // Handle special navigation
  if (opt.next === "__back_to_list") {
    activeException = null;
    document.getElementById("conversationPanel").innerHTML = getEmptyStateHTML();
    renderExceptionList();
    return;
  }

  if (opt.next === "__close") {
    // Show a closing message
    setTimeout(() => {
      const closeMsg = document.createElement("div");
      closeMsg.className = "message ai";
      closeMsg.innerHTML = `
        <div class="msg-avatar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 014 4v1a1 1 0 01-1 1H9a1 1 0 01-1-1V6a4 4 0 014-4z"/><path d="M5 12h14M8 16l-3 4M16 16l3 4M12 12v4"/></svg>
        </div>
        <div class="msg-content">
          <div class="msg-bubble">
            <p>Happy to help! If you need anything else, just select an exception from the list on the left. Have a great day!</p>
          </div>
        </div>
      `;
      container.appendChild(closeMsg);
      scrollToBottom(container);
    }, 400);
    return;
  }

  // Navigate to next node in the decision tree
  const tree = DECISION_TREES[exc.type];
  const nextNode = tree[opt.next];
  if (nextNode) {
    currentNode = opt.next;
    showNode(nextNode, exc);
  }
}

// ---------- Progress Tracker ----------
function updateProgress(step) {
  const tracker = document.getElementById("progressTracker");
  if (!tracker) return;

  tracker.querySelectorAll(".progress-step").forEach(el => {
    const s = parseInt(el.dataset.step);
    el.classList.toggle("done", s < step);
    el.classList.toggle("active", s === step);
  });

  tracker.querySelectorAll(".progress-line").forEach((el, i) => {
    el.classList.toggle("done", i + 1 < step);
  });
}

// ---------- Typing Indicator ----------
function showTyping(container) {
  const typing = document.createElement("div");
  typing.className = "message ai";
  typing.id = "typingIndicator";
  typing.innerHTML = `
    <div class="msg-avatar">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 014 4v1a1 1 0 01-1 1H9a1 1 0 01-1-1V6a4 4 0 014-4z"/><path d="M5 12h14M8 16l-3 4M16 16l3 4M12 12v4"/></svg>
    </div>
    <div class="msg-content">
      <div class="msg-bubble typing-dots"><span></span><span></span><span></span></div>
    </div>
  `;
  container.appendChild(typing);
  scrollToBottom(container);
}

function removeTyping(container) {
  const el = container.querySelector("#typingIndicator");
  if (el) el.remove();
}

// ---------- Comparison Panel ----------
function setupComparison() {
  const toggle = document.getElementById("comparisonToggle");
  const panel = document.getElementById("comparisonPanel");

  if (toggle && panel) {
    toggle.addEventListener("click", () => {
      toggle.classList.toggle("active");
      panel.classList.toggle("open");
    });
  }
}

// ---------- Markdown Renderer ----------
function renderMarkdown(text) {
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Blockquotes
  html = html.replace(/^&gt;\s?(.+)$/gm, "<blockquote>$1</blockquote>");
  html = html.replace(/<\/blockquote>\n<blockquote>/g, "<br>");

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

  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/_(.+?)_/g, "<em>$1</em>");
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/((?:<li>.*<\/li>\s*)+)/g, "<ul>$1</ul>");
  html = html.replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>");
  html = html.replace(/\n\n/g, "</p><p>");
  html = html.replace(/\n/g, "<br>");
  html = "<p>" + html + "</p>";
  html = html.replace(/<p>\s*<\/p>/g, "");

  return html;
}

// ---------- Helpers ----------
function scrollToBottom(el) {
  setTimeout(() => { el.scrollTop = el.scrollHeight; }, 50);
}

function getEmptyStateHTML() {
  return `
    <div class="empty-state">
      <div class="empty-state-content">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a4 4 0 014 4v1a1 1 0 01-1 1H9a1 1 0 01-1-1V6a4 4 0 014-4z"/>
            <path d="M5 12h14M8 16l-3 4M16 16l3 4M12 12v4"/>
          </svg>
        </div>
        <h2>AI Exception Handler</h2>
        <p>Select an exception from the list to start a guided resolution. The AI will walk you through the right questions and propose actions — no more getting lost in complex screens.</p>
        <div class="how-it-works">
          <h3>How it works</h3>
          <div class="step-list">
            <div class="step-item">
              <span class="step-number">1</span>
              <span class="step-text"><strong>Select an exception</strong> from the list — they're prioritized by severity and age</span>
            </div>
            <div class="step-item">
              <span class="step-number">2</span>
              <span class="step-text"><strong>Answer guided questions</strong> — the AI asks only what's relevant to your exception type</span>
            </div>
            <div class="step-item">
              <span class="step-number">3</span>
              <span class="step-text"><strong>Review the proposed action</strong> — create GRN, raise dispute, approve variance, etc.</span>
            </div>
            <div class="step-item">
              <span class="step-number">4</span>
              <span class="step-text"><strong>Confirm with one click</strong> — the AI executes the action and updates all systems</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
