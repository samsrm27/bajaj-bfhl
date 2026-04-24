/**
 * BFHL Processing Logic
 * Handles validation, deduplication, tree construction, cycle detection, and summary generation.
 */

// ─── Configuration ───────────────────────────────────────────────────────────
const USER_ID = "samsheer_03042005";
const EMAIL_ID = "sa4310@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2311003011861";

// ─── Validation ──────────────────────────────────────────────────────────────

/**
 * Validates that a trimmed entry matches the pattern: single uppercase letter -> single uppercase letter.
 * Self-loops (A->A) are invalid.
 */
function isValidEdge(entry) {
  const regex = /^([A-Z])->([A-Z])$/;
  const match = entry.match(regex);
  if (!match) return false;
  // Self-loop check
  if (match[1] === match[2]) return false;
  return true;
}

/**
 * Parses a valid edge string "X->Y" into { parent, child }.
 */
function parseEdge(entry) {
  const [parent, child] = entry.split("->");
  return { parent, child };
}

// ─── Core Processing ─────────────────────────────────────────────────────────

/**
 * Main processing function for the /bfhl endpoint.
 * @param {string[]} data - Array of node strings
 * @returns {object} Structured response
 */
function processBFHL(data) {
  const invalidEntries = [];
  const duplicateEdgesSet = new Set();
  const seenEdges = new Set();
  const validEdges = []; // { parent, child } after dedup

  // ── Step 1: Validate and deduplicate ─────────────────────────────────────
  for (const raw of data) {
    const entry = typeof raw === "string" ? raw.trim() : String(raw).trim();

    if (!isValidEdge(entry)) {
      invalidEntries.push(entry);
      continue;
    }

    const edgeKey = entry; // already trimmed & validated, e.g. "A->B"
    if (seenEdges.has(edgeKey)) {
      duplicateEdgesSet.add(edgeKey);
    } else {
      seenEdges.add(edgeKey);
      validEdges.push(parseEdge(entry));
    }
  }

  // ── Step 2: Handle multi-parent (diamond) case ───────────────────────────
  // A child may only have one parent; the first-encountered edge wins.
  const childToParent = new Map(); // child -> parent
  const effectiveEdges = [];       // edges that survive diamond filtering

  for (const edge of validEdges) {
    if (childToParent.has(edge.child)) {
      // silently discard subsequent parents for the same child
      continue;
    }
    childToParent.set(edge.child, edge.parent);
    effectiveEdges.push(edge);
  }

  // ── Step 3: Build adjacency and discover connected components ────────────
  const adjacency = new Map(); // parent -> [child, ...]
  const allNodes = new Set();

  for (const edge of effectiveEdges) {
    allNodes.add(edge.parent);
    allNodes.add(edge.child);
    if (!adjacency.has(edge.parent)) adjacency.set(edge.parent, []);
    adjacency.get(edge.parent).push(edge.child);
  }

  // Build undirected adjacency for component discovery
  const undirected = new Map();
  for (const node of allNodes) {
    undirected.set(node, []);
  }
  for (const edge of effectiveEdges) {
    undirected.get(edge.parent).push(edge.child);
    undirected.get(edge.child).push(edge.parent);
  }

  // BFS to find connected components
  const visited = new Set();
  const components = []; // each component is a Set of nodes

  for (const node of allNodes) {
    if (visited.has(node)) continue;
    const component = new Set();
    const queue = [node];
    visited.add(node);
    while (queue.length > 0) {
      const curr = queue.shift();
      component.add(curr);
      for (const neighbor of undirected.get(curr)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    components.push(component);
  }

  // ── Step 4: Process each component ───────────────────────────────────────
  const hierarchies = [];

  for (const component of components) {
    // Find root: a node in this component that never appears as a child
    const childrenInComponent = new Set();
    for (const edge of effectiveEdges) {
      if (component.has(edge.parent) && component.has(edge.child)) {
        childrenInComponent.add(edge.child);
      }
    }

    let roots = [];
    for (const node of component) {
      if (!childrenInComponent.has(node)) {
        roots.push(node);
      }
    }

    // Sort roots lexicographically
    roots.sort();

    // Determine if this component has a cycle
    const hasCycle = detectCycle(component, adjacency);

    if (hasCycle) {
      // Pure cycle or cycle in group — use lexicographically smallest node as root
      const sortedNodes = [...component].sort();
      hierarchies.push({
        root: sortedNodes[0],
        tree: {},
        has_cycle: true,
      });
    } else {
      // Valid tree(s) in this component
      // Normally there's one root per component after diamond filtering
      const root = roots.length > 0 ? roots[0] : [...component].sort()[0];
      const tree = buildTree(root, adjacency);
      const depth = calcDepth(tree);

      hierarchies.push({
        root: root,
        tree: tree,
        depth: depth,
      });
    }
  }

  // Sort hierarchies: non-cyclic trees first (by root), then cyclic ones
  // Actually, spec says return them in the order they are discovered,
  // but let's keep original encounter order based on first edge appearance.
  // Components are already in encounter order from the iteration above.

  // ── Step 5: Build summary ────────────────────────────────────────────────
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = "";
  let maxDepth = 0;

  for (const h of hierarchies) {
    if (h.has_cycle) {
      totalCycles++;
    } else {
      totalTrees++;
      if (
        h.depth > maxDepth ||
        (h.depth === maxDepth && (largestTreeRoot === "" || h.root < largestTreeRoot))
      ) {
        maxDepth = h.depth;
        largestTreeRoot = h.root;
      }
    }
  }

  return {
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: [...duplicateEdgesSet],
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot,
    },
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Detect if a cycle exists in the directed subgraph of a component.
 * Uses DFS with color marking (white/gray/black).
 */
function detectCycle(component, adjacency) {
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map();
  for (const node of component) {
    color.set(node, WHITE);
  }

  function dfs(node) {
    color.set(node, GRAY);
    const children = adjacency.get(node) || [];
    for (const child of children) {
      if (!component.has(child)) continue; // skip edges outside component
      if (color.get(child) === GRAY) return true;  // back edge → cycle
      if (color.get(child) === WHITE && dfs(child)) return true;
    }
    color.set(node, BLACK);
    return false;
  }

  for (const node of component) {
    if (color.get(node) === WHITE) {
      if (dfs(node)) return true;
    }
  }
  return false;
}

/**
 * Build a nested tree object from a root using directed adjacency.
 */
function buildTree(root, adjacency) {
  const tree = {};
  const children = adjacency.get(root) || [];
  // Sort children lexicographically for consistent output
  const sortedChildren = [...children].sort();
  const subtree = {};
  for (const child of sortedChildren) {
    const childTree = buildTree(child, adjacency);
    Object.assign(subtree, childTree);
  }
  tree[root] = subtree;
  return tree;
}

/**
 * Calculate the depth (number of nodes on the longest root-to-leaf path) of a nested tree object.
 */
function calcDepth(tree) {
  if (!tree || typeof tree !== "object") return 0;
  const keys = Object.keys(tree);
  if (keys.length === 0) return 0;

  let maxDepth = 0;
  for (const key of keys) {
    const childDepth = calcDepthInner(tree[key]);
    maxDepth = Math.max(maxDepth, 1 + childDepth);
  }
  return maxDepth;
}

function calcDepthInner(subtree) {
  if (!subtree || typeof subtree !== "object") return 0;
  const keys = Object.keys(subtree);
  if (keys.length === 0) return 0;

  let maxDepth = 0;
  for (const key of keys) {
    const childDepth = calcDepthInner(subtree[key]);
    maxDepth = Math.max(maxDepth, 1 + childDepth);
  }
  return maxDepth;
}

module.exports = { processBFHL };
