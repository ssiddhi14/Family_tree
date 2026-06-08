import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day:   "2-digit",
      month: "short",
      year:  "numeric",
    });
  } catch {
    return iso;
  }
}

const SOCIETY_LABEL = { PAT: "Patriarchal", MAT: "Matriarchal" };
const SOCIETY_COLOR = { PAT: "#1e293b",     MAT: "#6d28d9"     };

// ── Tree Card ─────────────────────────────────────────────────────────────────
function TreeCard({ tree, onOpen, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div style={{
      background:   "#fff",
      border:       "1px solid #e2e8f0",
      borderRadius: 16,
      padding:      "20px 22px",
      boxShadow:    "0 2px 12px rgba(0,0,0,0.07)",
      display:      "flex",
      flexDirection: "column",
      gap:          12,
      transition:   "box-shadow 0.2s",
    }}>
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
            {tree.family_name || "Untitled Tree"}
          </p>
          <p style={{ margin: "2px 0 0", fontSize: 11, color: "#94a3b8", fontFamily: "monospace" }}>
            {tree.tree_id}
          </p>
        </div>
        <span style={{
          background:   SOCIETY_COLOR[tree.society_type] || "#4b5563",
          color:        "#fff",
          fontSize:     11,
          fontWeight:   700,
          padding:      "3px 10px",
          borderRadius: 99,
        }}>
          {SOCIETY_LABEL[tree.society_type] || tree.society_type}
        </span>
      </div>

      {/* Dates */}
      <div style={{ display: "flex", gap: 20, fontSize: 12, color: "#64748b" }}>
        <span>📅 Created: <strong>{formatDate(tree.created_at)}</strong></span>
        <span>🔄 Updated: <strong>{formatDate(tree.updated_at)}</strong></span>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <button
          onClick={() => onOpen(tree.tree_id)}
          style={{
            flex:         1,
            background:   "#2563eb",
            color:        "#fff",
            border:       "none",
            borderRadius: 10,
            padding:      "9px 0",
            fontSize:     13,
            fontWeight:   600,
            cursor:       "pointer",
          }}
        >
          🌳 Open Tree
        </button>

        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            style={{
              background:   "#fee2e2",
              color:        "#dc2626",
              border:       "1px solid #fca5a5",
              borderRadius: 10,
              padding:      "9px 16px",
              fontSize:     13,
              fontWeight:   600,
              cursor:       "pointer",
            }}
          >
            🗑 Delete
          </button>
        ) : (
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={() => { onDelete(tree.tree_id); setConfirmDelete(false); }}
              style={{
                background: "#dc2626", color: "#fff",
                border: "none", borderRadius: 10,
                padding: "9px 14px", fontSize: 12,
                fontWeight: 600, cursor: "pointer",
              }}
            >
              Confirm
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              style={{
                background: "#f1f5f9", color: "#475569",
                border: "none", borderRadius: 10,
                padding: "9px 14px", fontSize: 12,
                fontWeight: 600, cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard() {
  const navigate = useNavigate();
  const [trees,   setTrees]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  const fetchTrees = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await API.get("/tree/my-trees");
      setTrees(res.data.trees || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load your trees. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTrees(); }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const handleOpen = (treeId) => {
    navigate(`/tree/${treeId}`);
  };

  const handleDelete = async (treeId) => {
    try {
      await API.delete(`/tree/${treeId}`);
      setTrees((prev) => prev.filter((t) => t.tree_id !== treeId));
    } catch (err) {
      alert("Failed to delete tree.");
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "system-ui, sans-serif" }}>

      {/* ── Navbar ── */}
      <div style={{
        background:    "#fff",
        borderBottom:  "1px solid #e2e8f0",
        padding:       "16px 32px",
        display:       "flex",
        justifyContent: "space-between",
        alignItems:    "center",
        boxShadow:     "0 1px 6px rgba(0,0,0,0.06)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 26 }}>🌳</span>
          <span style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
            Family Tree
          </span>
        </div>
        <button
          onClick={handleLogout}
          style={{
            background:   "#fee2e2",
            color:        "#dc2626",
            border:       "1px solid #fca5a5",
            borderRadius: 10,
            padding:      "8px 18px",
            fontSize:     13,
            fontWeight:   600,
            cursor:       "pointer",
          }}
        >
          Logout
        </button>
      </div>

      {/* ── Main content ── */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 24px" }}>

        {/* Section header */}
        <div style={{
          display:        "flex",
          justifyContent: "space-between",
          alignItems:     "center",
          marginBottom:   28,
        }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: "#0f172a" }}>
              My Family Trees
            </h1>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
              {trees.length > 0
                ? `You have ${trees.length} tree${trees.length > 1 ? "s" : ""}`
                : "No trees yet — create your first one!"}
            </p>
          </div>
          <button
            onClick={() => navigate("/create-tree")}
            style={{
              background:   "#2563eb",
              color:        "#fff",
              border:       "none",
              borderRadius: 12,
              padding:      "11px 22px",
              fontSize:     14,
              fontWeight:   700,
              cursor:       "pointer",
              boxShadow:    "0 3px 10px rgba(37,99,235,0.3)",
            }}
          >
            + Create New Tree
          </button>
        </div>

        {/* Content area */}
        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#64748b", fontSize: 16 }}>
            Loading your trees…
          </div>
        ) : error ? (
          <div style={{
            background: "#fee2e2", color: "#dc2626",
            borderRadius: 12, padding: "16px 20px",
            fontSize: 14, fontWeight: 600,
          }}>
            {error}
            <button
              onClick={fetchTrees}
              style={{ marginLeft: 16, background: "none", border: "none",
                color: "#dc2626", cursor: "pointer", textDecoration: "underline" }}
            >
              Retry
            </button>
          </div>
        ) : trees.length === 0 ? (
          /* Empty state */
          <div style={{
            background:    "#fff",
            border:        "2px dashed #cbd5e1",
            borderRadius:  20,
            padding:       "60px 40px",
            textAlign:     "center",
          }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🌱</div>
            <p style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>
              No family trees yet
            </p>
            <p style={{ fontSize: 14, color: "#64748b", margin: "0 0 24px" }}>
              Start by creating your first family tree
            </p>
            <button
              onClick={() => navigate("/create-tree")}
              style={{
                background: "#2563eb", color: "#fff",
                border: "none", borderRadius: 12,
                padding: "12px 28px", fontSize: 15,
                fontWeight: 700, cursor: "pointer",
              }}
            >
              Create Family Tree
            </button>
          </div>
        ) : (
          /* Tree cards grid */
          <div style={{
            display:             "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))",
            gap:                 20,
          }}>
            {trees.map((tree) => (
              <TreeCard
                key={tree.tree_id}
                tree={tree}
                onOpen={handleOpen}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
