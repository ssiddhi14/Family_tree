import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { useEffect, useCallback, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import API from "../api/api";
import CustomNode from "../components/CustomNode";
import RelationPanel from "../components/RelationPanel";

// ─── Layout constants ──────────────────────────────────────────────────────
const NODE_W   = 230;
const NODE_H   = 310;
const PAIR_GAP = 60;
const H_GAP    = 90;
const V_GAP    = 140;

const nodeTypes = { custom: CustomNode };

// ─── Lineage color palette ─────────────────────────────────────────────────
const LINEAGE_PALETTE = [
  "#2563eb", "#7c3aed", "#ea580c", "#16a34a", "#db2777",
  "#0891b2", "#ca8a04", "#dc2626", "#0d9488", "#9333ea",
];

let _colorIndex = 0;
function nextColor() {
  const c = LINEAGE_PALETTE[_colorIndex % LINEAGE_PALETTE.length];
  _colorIndex++;
  return c;
}

// ─── Layout helpers ───────────────────────────────────────────────────────
function coupleW(numSpouses) {
  return numSpouses === 0 ? NODE_W : NODE_W * (numSpouses + 1) + PAIR_GAP * numSpouses;
}

function allChildren(node) {
  const kids = [];
  for (const sp of node.spouses  || []) for (const c of sp.children  || []) kids.push(c);
  for (const c  of node.children || []) kids.push(c);
  return kids;
}

function measureWidth(node) {
  const cw       = coupleW((node.spouses || []).length);
  const children = allChildren(node);
  if (!children.length) return cw;
  const childTotal =
    children.reduce((s, c) => s + measureWidth(c), 0) + H_GAP * (children.length - 1);
  return Math.max(cw, childTotal);
}

function mergeColors(a, b) {
  const seen   = new Set(a);
  const result = [...a];
  for (const c of b) if (!seen.has(c)) { seen.add(c); result.push(c); }
  return result;
}

// ─── Layout engine ────────────────────────────────────────────────────────
/**
 * Recursively builds React Flow nodes + edges from the backend tree structure.
 *
 * refreshFn  — stable wrapper that always calls the latest fetchTree via ref
 * onNodeClick — opens the side panel for the clicked node
 * treeId      — URL param, needed so add-parent can update HAS_ROOT
 */
function layoutSubtree(node, centerX, y, refreshFn, onNodeClick, treeId, inheritedColors = []) {
  const nodes = [];
  const edges = [];

  const { member, spouses = [] } = node;
  // all children across spouses + orphan top-level children
  const coupleChildren = allChildren(node);

  const ownColor      = inheritedColors.length > 0
    ? inheritedColors[inheritedColors.length - 1]
    : nextColor();
  const primaryColors = inheritedColors.length > 0 ? inheritedColors : [ownColor];

  const numSpouses   = spouses.length;
  const totalCoupleW = coupleW(numSpouses);
  const primaryX     = centerX - totalCoupleW / 2;
  const coupleCenter = primaryX + totalCoupleW / 2;

  // ── Primary (lineage holder) node ───────────────────────────────────────
  nodes.push({
    id:   member.member_id,
    type: "custom",
    position: { x: primaryX, y },
    data: {
      label:             member.name,
      society:           member.society_type   || "N/A",
      tree_society:      member.tree_society   || "PAT",
      gender:            member.gender,
      marital_status:    member.marital_status,
      is_spouse:         member.is_spouse        || false,
      is_lineage_holder: member.is_lineage_holder || false,
      is_cross_society:  false,
      member_id:         member.member_id,
      tree_id:           treeId,
      lineageColors:     primaryColors,
      refreshTree:       refreshFn,
      onNodeClick,
    },
  });

  // ── Spouse nodes ─────────────────────────────────────────────────────────
  const spouseColors = [];
  spouses.forEach((sp, idx) => {
    const spX     = primaryX + NODE_W + PAIR_GAP + idx * (NODE_W + PAIR_GAP);
    const spColor = nextColor();
    spouseColors.push(spColor);

    nodes.push({
      id:   sp.member_id,
      type: "custom",
      position: { x: spX, y },
      data: {
        label:                 sp.name,
        society:               sp.society_type   || "N/A",
        tree_society:          sp.tree_society   || "PAT",
        gender:                sp.gender,
        marital_status:        sp.marital_status,
        is_spouse:             true,
        is_lineage_holder:     sp.is_lineage_holder     || false,
        is_cross_society:      sp.is_cross_society      || false,
        cross_society_tree_id: sp.cross_society_tree_id || null,
        member_id:             sp.member_id,
        tree_id:               treeId,
        lineageColors:         [spColor],
        refreshTree:           refreshFn,
        onNodeClick,
      },
    });

    // Marriage edge: primary ↔ spouse (chain if multiple spouses)
    const srcId = idx === 0 ? member.member_id : spouses[idx - 1].member_id;
    edges.push({
      id:           `marriage-${member.member_id}-${sp.member_id}`,
      source:       srcId,
      target:       sp.member_id,
      sourceHandle: "right",
      targetHandle: "left",
      type:         "smoothstep",
      label:        "♥",
      labelStyle:   { fill: "#e91e8c", fontWeight: 800, fontSize: 14 },
      labelBgStyle: { fill: "#fff0f6", borderRadius: 6 },
      style:        { stroke: "#e91e8c", strokeWidth: 2 },
    });
  });

  // ── Children ─────────────────────────────────────────────────────────────
  if (coupleChildren.length > 0) {
    const childY      = y + NODE_H + V_GAP;
    const childWidths = coupleChildren.map(measureWidth);
    const totalChildW =
      childWidths.reduce((s, w) => s + w, 0) + H_GAP * (coupleChildren.length - 1);
    let cursorX = coupleCenter - totalChildW / 2;

    // Map each child back to the spouse index it belongs to (for color + edge)
    const childToSpouseIdx = new Map();
    spouses.forEach((sp, idx) => {
      for (const c of sp.children || []) {
        childToSpouseIdx.set(c.member.member_id, idx);
      }
    });

    coupleChildren.forEach((childNode, ci) => {
      const childW      = childWidths[ci];
      const childCenter = cursorX + childW / 2;

      const spIdx       = childToSpouseIdx.get(childNode.member.member_id);
      const spouseColor = spIdx !== undefined ? spouseColors[spIdx] : null;
      const childOwn    = nextColor();
      const parentCols  = spouseColor
        ? mergeColors(primaryColors, [spouseColor])
        : [...primaryColors];
      const childInherited = mergeColors(parentCols, [childOwn]);

      // Solid edge: primary → child
      edges.push({
        id:           `pe-${member.member_id}-${childNode.member.member_id}`,
        source:       member.member_id,
        target:       childNode.member.member_id,
        sourceHandle: "bottom",
        targetHandle: "top",
        type:         "smoothstep",
        style:        { stroke: "#475569", strokeWidth: 2 },
      });

      // Dashed edge: spouse → child
      if (spIdx !== undefined) {
        edges.push({
          id:           `se-${spouses[spIdx].member_id}-${childNode.member.member_id}`,
          source:       spouses[spIdx].member_id,
          target:       childNode.member.member_id,
          sourceHandle: "bottom",
          targetHandle: "top",
          type:         "smoothstep",
          style:        { stroke: "#e91e8c", strokeWidth: 1.5, strokeDasharray: "5 4" },
        });
      }

      // Recurse into child subtree
      const sub = layoutSubtree(
        childNode, childCenter, childY,
        refreshFn, onNodeClick, treeId, childInherited
      );
      nodes.push(...sub.nodes);
      edges.push(...sub.edges);

      cursorX += childW + H_GAP;
    });
  }

  return { nodes, edges };
}

// ─── Component ────────────────────────────────────────────────────────────
function TreeView() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode]  = useState(null);
  const [treeMeta, setTreeMeta]          = useState(null); // { family_name, tree_society }

  // ref always points to the latest fetchTree — lets nodes/panel call it without stale closures
  const fetchTreeRef = useRef(null);
  const stableRefresh = useCallback(() => { fetchTreeRef.current?.(); }, []);

  // When a node card is clicked, open (or toggle) the side panel
  const handleNodeClick = useCallback((nodeData) => {
    setSelectedNode(prev =>
      prev?.data?.member_id === nodeData.member_id ? null : { data: nodeData }
    );
  }, []);

  const fetchTree = useCallback(async () => {
    try {
      console.log("[fetchTree] fetching /tree/" + id);
      const res      = await API.get(`/tree/${id}`);
      const treeData = res.data;
      if (!treeData?.member) { console.warn("No tree data:", treeData); return; }

      console.log("[fetchTree] root member:", treeData.member?.name, "children:", treeData.children?.length, "spouses:", treeData.spouses?.length);

      // Store meta for top bar display
      setTreeMeta({
        family_name:  treeData.member?.name || "Family Tree",
        tree_society: treeData.member?.tree_society || "PAT",
      });
      _colorIndex = 0;

      const { nodes: n, edges: e } = layoutSubtree(
        treeData,
        700, 80,
        stableRefresh,
        handleNodeClick,
        id
      );
      console.log("[fetchTree] rendered nodes:", n.length);
      setNodes(n);
      setEdges(e);
    } catch (err) {
      console.error("Failed to load tree:", err);
    }
  }, [id, handleNodeClick, stableRefresh]);

  // Keep ref in sync with latest fetchTree
  fetchTreeRef.current = fetchTree;

  useEffect(() => { fetchTree(); }, [fetchTree]);

  const handlePaneClick = useCallback(() => setSelectedNode(null), []);

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#f0f4ff", position: "relative" }}>

      {/* ── Top bar ── */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 10,
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(8px)",
        borderBottom: "1px solid #e2e8f0",
        padding: "10px 20px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 22 }}>🌳</span>
          <span style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>Family Tree</span>
          {treeMeta && (
            <span style={{
              background: treeMeta.tree_society === "PAT" ? "#1e293b" : "#6d28d9",
              color: "#fff",
              fontSize: 11, fontWeight: 700,
              padding: "3px 10px", borderRadius: 99,
            }}>
              {treeMeta.tree_society === "PAT" ? "👨 Patriarchal" : "👩 Matriarchal"}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {selectedNode && (
            <span style={{
              background: "#eff6ff", color: "#1d4ed8",
              border: "1px solid #bfdbfe",
              borderRadius: 10, padding: "6px 14px",
              fontSize: 12, fontWeight: 600,
            }}>
              ✎ {selectedNode.data.label}
            </span>
          )}
          <button
            onClick={() => navigate("/dashboard")}
            style={{
              background: "#f1f5f9", color: "#475569",
              border: "none", borderRadius: 10,
              padding: "7px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}
          >
            ← Dashboard
          </button>
        </div>
      </div>

      {/* ── React Flow canvas ── */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        onPaneClick={handlePaneClick}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        style={{ paddingTop: 52 }}
      >
        <Background color="#c7d2fe" gap={28} size={1} />
        <Controls style={{ bottom: 20, left: 20 }} />
        <MiniMap
          nodeColor={(n) => {
            const cols = n.data?.lineageColors;
            return cols?.length ? cols[cols.length - 1] : "#94a3b8";
          }}
          pannable
          zoomable
          style={{ bottom: 20, right: selectedNode ? 380 : 20, transition: "right 0.2s" }}
        />
      </ReactFlow>

      {/* ── Side relation panel ── */}
      {selectedNode && (
        <RelationPanel
          selectedNode={selectedNode}
          onClose={() => setSelectedNode(null)}
          refreshTree={stableRefresh}
        />
      )}
    </div>
  );
}

export default TreeView;
