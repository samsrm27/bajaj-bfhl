/* ═══════════════════════════════════════════════════════════════════════════
   BFHL Frontend — App Logic
   ═══════════════════════════════════════════════════════════════════════════ */

// ─── DOM References ───────────────────────────────────────────────────────
const nodeInput = document.getElementById("nodeInput");
const entryCount = document.getElementById("entryCount");
const submitBtn = document.getElementById("submitBtn");
const clearBtn = document.getElementById("clearBtn");
const exampleBtn = document.getElementById("exampleBtn");
const loader = document.getElementById("loader");
const errorCard = document.getElementById("errorCard");
const errorMessage = document.getElementById("errorMessage");
const results = document.getElementById("results");
const summaryGrid = document.getElementById("summaryGrid");
const hierarchiesGrid = document.getElementById("hierarchiesGrid");
const invalidCard = document.getElementById("invalidCard");
const invalidList = document.getElementById("invalidList");
const duplicateCard = document.getElementById("duplicateCard");
const duplicateList = document.getElementById("duplicateList");
const jsonOutput = document.getElementById("jsonOutput");
const copyJsonBtn = document.getElementById("copyJsonBtn");

// ─── Constants ────────────────────────────────────────────────────────────
const EXAMPLE_INPUT = 'A->B, A->C, B->D, C->E, E->F, X->Y, Y->Z, Z->X, P->Q, Q->R, G->H, G->H, G->I, hello, 1->2, A->';

// Determine API URL: same origin in production, or explicit for dev
const API_URL = window.location.origin + "/bfhl";

// ─── Background Particles ────────────────────────────────────────────────
(function initParticles() {
  const container = document.getElementById("bgParticles");
  for (let i = 0; i < 30; i++) {
    const particle = document.createElement("div");
    particle.className = "particle";
    particle.style.left = Math.random() * 100 + "%";
    particle.style.top = Math.random() * 100 + "%";
    particle.style.animationDelay = Math.random() * 8 + "s";
    particle.style.animationDuration = 6 + Math.random() * 6 + "s";
    particle.style.width = 2 + Math.random() * 3 + "px";
    particle.style.height = particle.style.width;
    container.appendChild(particle);
  }
})();

// ─── Entry Counter ────────────────────────────────────────────────────────
nodeInput.addEventListener("input", updateEntryCount);

function updateEntryCount() {
  const raw = nodeInput.value.trim();
  if (!raw) {
    entryCount.textContent = "0";
    return;
  }
  const entries = raw.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
  entryCount.textContent = entries.length;
}

// ─── Buttons ──────────────────────────────────────────────────────────────
submitBtn.addEventListener("click", handleSubmit);
clearBtn.addEventListener("click", handleClear);
exampleBtn.addEventListener("click", handleExample);
copyJsonBtn.addEventListener("click", handleCopyJson);

function handleClear() {
  nodeInput.value = "";
  updateEntryCount();
  results.style.display = "none";
  errorCard.style.display = "none";
}

function handleExample() {
  nodeInput.value = EXAMPLE_INPUT;
  updateEntryCount();
}

let rawJsonResponse = "";

function handleCopyJson() {
  navigator.clipboard.writeText(rawJsonResponse).then(() => {
    copyJsonBtn.textContent = "Copied!";
    setTimeout(() => (copyJsonBtn.textContent = "Copy"), 1500);
  });
}

// ─── Submit Handler ───────────────────────────────────────────────────────
async function handleSubmit() {
  const raw = nodeInput.value.trim();
  if (!raw) {
    showError("Please enter at least one node relationship.");
    return;
  }

  const data = raw.split(",").map((s) => s.trim()).filter((s) => s.length > 0);

  // UI states
  errorCard.style.display = "none";
  results.style.display = "none";
  loader.style.display = "flex";
  submitBtn.disabled = true;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.error || `Server responded with status ${response.status}`);
    }

    const result = await response.json();
    rawJsonResponse = JSON.stringify(result, null, 2);
    renderResults(result);
  } catch (err) {
    showError(err.message || "Failed to connect to the API. Please try again.");
  } finally {
    loader.style.display = "none";
    submitBtn.disabled = false;
  }
}

// ─── Error Display ────────────────────────────────────────────────────────
function showError(msg) {
  errorMessage.textContent = msg;
  errorCard.style.display = "block";
  errorCard.classList.add("fade-in");
}

// ─── Render Results ───────────────────────────────────────────────────────
function renderResults(data) {
  renderSummary(data.summary, data.invalid_entries, data.duplicate_edges);
  renderHierarchies(data.hierarchies);
  renderIssues(data.invalid_entries, data.duplicate_edges);
  renderJson(data);

  results.style.display = "block";
  results.classList.add("fade-in");

  // Scroll to results smoothly
  setTimeout(() => {
    document.getElementById("summarySection").scrollIntoView({ behavior: "smooth", block: "start" });
  }, 100);
}

// ─── Summary Cards ────────────────────────────────────────────────────────
function renderSummary(summary, invalidEntries, duplicateEdges) {
  const cards = [
    {
      cls: "card-trees",
      label: "Valid Trees",
      value: summary.total_trees,
    },
    {
      cls: "card-cycles",
      label: "Cycles Detected",
      value: summary.total_cycles,
    },
    {
      cls: "card-root",
      label: "Largest Tree Root",
      value: summary.largest_tree_root || "—",
    },
    {
      cls: "card-invalid",
      label: "Invalid Entries",
      value: invalidEntries.length,
    },
  ];

  summaryGrid.innerHTML = cards
    .map(
      (card, i) => `
    <div class="summary-card ${card.cls} fade-in" style="animation-delay: ${i * 80}ms">
      <div class="summary-label">${card.label}</div>
      <div class="summary-value">${card.value}</div>
    </div>
  `
    )
    .join("");
}

// ─── Hierarchies ──────────────────────────────────────────────────────────
function renderHierarchies(hierarchies) {
  hierarchiesGrid.innerHTML = hierarchies
    .map((h, i) => {
      const isCycle = h.has_cycle === true;
      const badgeClass = isCycle ? "cycle-badge" : "tree-badge";
      const typeLabel = isCycle ? "Cyclic Group" : "Tree";

      let tagsHTML = "";
      if (isCycle) {
        tagsHTML += `<span class="tag tag-cycle">CYCLE</span>`;
      } else {
        tagsHTML += `<span class="tag tag-tree-type">TREE</span>`;
        if (h.depth !== undefined) {
          tagsHTML += `<span class="tag tag-depth">Depth: ${h.depth}</span>`;
        }
      }

      let treeHTML;
      if (isCycle) {
        treeHTML = `
          <div class="cycle-indicator">
            <div class="cycle-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" stroke="#f87171" stroke-width="1.5" fill="none"/>
                <path d="M8 12a4 4 0 108 0 4 4 0 00-8 0" stroke="#f87171" stroke-width="1.5" fill="none"/>
                <path d="M12 8v0" stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <span>Cycle detected — no tree structure available</span>
          </div>`;
      } else {
        treeHTML = `<div class="tree-visual">${renderTreeNodes(h.tree, true)}</div>`;
      }

      return `
        <div class="hierarchy-card fade-in" style="animation-delay: ${i * 100}ms">
          <div class="hierarchy-header">
            <div class="hierarchy-root">
              <div class="root-badge ${badgeClass}">${escapeHtml(h.root)}</div>
              <div class="root-info">
                <h3>Root: ${escapeHtml(h.root)}</h3>
                <p>${typeLabel}</p>
              </div>
            </div>
            <div class="hierarchy-tags">${tagsHTML}</div>
          </div>
          ${treeHTML}
        </div>`;
    })
    .join("");
}

function renderTreeNodes(tree, isRoot) {
  if (!tree || typeof tree !== "object") return "";
  const keys = Object.keys(tree);
  if (keys.length === 0) return "";

  return keys
    .map((key) => {
      const children = tree[key];
      const hasChildren = children && Object.keys(children).length > 0;
      const rootClass = isRoot ? "tree-root" : "";

      return `
      <div class="tree-node ${rootClass}">
        <div class="tree-node-label">
          <span class="tree-node-dot"></span>
          ${escapeHtml(key)}
        </div>
        ${hasChildren ? renderTreeNodes(children, false) : ""}
      </div>`;
    })
    .join("");
}

// ─── Issues ───────────────────────────────────────────────────────────────
function renderIssues(invalidEntries, duplicateEdges) {
  if (invalidEntries.length > 0) {
    invalidCard.style.display = "block";
    invalidList.innerHTML = invalidEntries
      .map((e) => `<span class="entry-tag invalid-tag">${escapeHtml(e) || '""'}</span>`)
      .join("");
  } else {
    invalidCard.style.display = "none";
  }

  if (duplicateEdges.length > 0) {
    duplicateCard.style.display = "block";
    duplicateList.innerHTML = duplicateEdges
      .map((e) => `<span class="entry-tag duplicate-tag">${escapeHtml(e)}</span>`)
      .join("");
  } else {
    duplicateCard.style.display = "none";
  }
}

// ─── JSON Output ──────────────────────────────────────────────────────────
function renderJson(data) {
  const json = JSON.stringify(data, null, 2);
  jsonOutput.innerHTML = syntaxHighlightJson(json);
}

function syntaxHighlightJson(json) {
  return json.replace(
    /("(\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    function (match) {
      let cls = "json-number";
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = "json-key";
          // Remove the trailing colon from the match for styling
          return `<span class="${cls}">${escapeHtml(match.slice(0, -1))}</span>:`;
        } else {
          cls = "json-string";
        }
      } else if (/true|false/.test(match)) {
        cls = "json-bool";
      } else if (/null/.test(match)) {
        cls = "json-null";
      }
      return `<span class="${cls}">${escapeHtml(match)}</span>`;
    }
  );
}

// ─── Utilities ────────────────────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ─── Keyboard shortcut ───────────────────────────────────────────────────
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    handleSubmit();
  }
});
