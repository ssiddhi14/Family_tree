import { useState } from "react";
import { Handle, Position } from "@xyflow/react";

// ─── Color dot component ───────────────────────────────────────────────────
function ColorDots({ colors = [] }) {
  if (!colors.length) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, justifyContent: "center", marginTop: 4 }}>
      {colors.map((color, i) => (
        <span key={i} title={color} style={{
          display: "inline-block", width: 12, height: 12,
          borderRadius: "50%", background: color,
          border: "1.5px solid rgba(0,0,0,0.12)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
        }} />
      ))}
    </div>
  );
}

// ─── New Tree Modal ────────────────────────────────────────────────────────
function NewTreeModal({ personName, defaultSociety, onConfirm, onCancel }) {
  const [familyName,  setFamilyName]  = useState(`${personName}'s Family`);
  const [societyType, setSocietyType] = useState(defaultSociety || "PAT");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!familyName.trim()) return;
    onConfirm(familyName.trim(), societyType);
  };

  // Overlay sits above React Flow but inside the node DOM
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.45)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
      onClick={(e) => { e.stopPropagation(); onCancel(); }}
    >
      <div
        style={{
          background: "#fff", borderRadius: 20,
          padding: "28px 28px 24px",
          width: 380, maxWidth: "90vw",
          boxShadow: "0 12px 48px rgba(0,0,0,0.22)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              🌳 Create New Family Tree
            </p>
            <p style={{ margin: "3px 0 0", fontSize: 12, color: "#64748b" }}>
              for <strong>{personName}</strong>
            </p>
          </div>
          <button
            onClick={onCancel}
            style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
          >✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Family name */}
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 5 }}>
            Family Name *
          </label>
          <input
            value={familyName}
            onChange={e => setFamilyName(e.target.value)}
            required
            placeholder="e.g. Sharma Family"
            style={{
              width: "100%", border: "1px solid #e2e8f0", borderRadius: 10,
              padding: "10px 12px", fontSize: 13, marginBottom: 14,
              outline: "none", boxSizing: "border-box", background: "#f8fafc",
            }}
          />

          {/* Society type */}
          <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 5 }}>
            Society Type * <span style={{ fontWeight: 400, color: "#94a3b8" }}>(determines lineage rules)</span>
          </label>
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            {["PAT", "MAT"].map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setSocietyType(s)}
                style={{
                  flex: 1, padding: "10px 0",
                  borderRadius: 12, border: "2px solid",
                  borderColor: societyType === s
                    ? (s === "PAT" ? "#1e293b" : "#6d28d9")
                    : "#e2e8f0",
                  background: societyType === s
                    ? (s === "PAT" ? "#1e293b" : "#6d28d9")
                    : "#f8fafc",
                  color: societyType === s ? "#fff" : "#475569",
                  fontSize: 13, fontWeight: 700, cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                {s === "PAT" ? "👨 Patriarchal" : "👩 Matriarchal"}
                <div style={{ fontSize: 10, fontWeight: 400, marginTop: 2, opacity: 0.8 }}>
                  {s === "PAT" ? "Male carries lineage" : "Female carries lineage"}
                </div>
              </button>
            ))}
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={onCancel}
              style={{
                flex: 1, background: "#f1f5f9", color: "#475569",
                border: "none", borderRadius: 10,
                padding: "11px 0", fontSize: 13, fontWeight: 600, cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                flex: 2,
                background: societyType === "PAT" ? "#1e293b" : "#6d28d9",
                color: "#fff", border: "none", borderRadius: 10,
                padding: "11px 0", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}
            >
              Create Tree
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────
function CustomNode({ data }) {
  const [newTreeLoading, setNewTreeLoading] = useState(false);
  const [showNewTreeModal, setShowNewTreeModal] = useState(false);

  // Invisible midpoint node
  if (data.hidden) {
    return (
      <>
        <Handle type="target" position={Position.Top}    id="top"    style={{ opacity: 0 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" style={{ opacity: 0 }} />
      </>
    );
  }

  // Cross-society "New Tree" / "Open Tree" button handler
  const handleNewTreeClick = (e) => {
    e.stopPropagation();
    if (data.cross_society_tree_id) {
      window.open(`/tree/${data.cross_society_tree_id}`, "_blank");
      return;
    }
    setShowNewTreeModal(true);
  };

  const handleNewTreeConfirm = async (familyName, societyType) => {
    setShowNewTreeModal(false);
    setNewTreeLoading(true);
    try {
      const API = (await import("../api/api")).default;
      const res = await API.post("/tree/create-from-member", {
        member_id:    data.member_id,
        family_name:  familyName,
        society_type: societyType,
      });
      data.refreshTree?.();
      window.open(`/tree/${res.data.tree_id}`, "_blank");
    } catch (err) {
      alert("Failed to create new tree.");
    } finally {
      setNewTreeLoading(false);
    }
  };

  const lineageColor = data.lineageColors?.length
    ? data.lineageColors[data.lineageColors.length - 1]
    : "#94a3b8";

  const genderColor =
    data.gender === "Male"   ? "#3b82f6" :
    data.gender === "Female" ? "#ec4899" : "#9ca3af";

  const societyBg =
    data.society === "PAT" ? "#1e293b" :
    data.society === "MAT" ? "#6d28d9" : "#4b5563";

  const cardBorder = data.is_cross_society
    ? "2px dashed #f59e0b"
    : data.is_lineage_holder
    ? `2px solid ${lineageColor}`
    : "1px solid #e2e8f0";

  const avatar =
    data.image ||
    (data.gender === "Female"
      ? "https://cdn-icons-png.flaticon.com/512/6997/6997662.png"
      : "https://cdn-icons-png.flaticon.com/512/149/149071.png");

  return (
    <>
      {/* ── Handles ── */}
      <Handle type="target" position={Position.Top}    id="top"    style={{ background: "#64748b", width: 8, height: 8 }} />
      <Handle type="target" position={Position.Left}   id="left"   style={{ background: "#e91e8c", width: 8, height: 8 }} />
      <Handle type="source" position={Position.Right}  id="right"  style={{ background: "#e91e8c", width: 8, height: 8 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" style={{ background: "#64748b", width: 8, height: 8 }} />

      {/* ── New Tree Modal ── */}
      {showNewTreeModal && (
        <NewTreeModal
          personName={data.label}
          defaultSociety={data.society}
          onConfirm={handleNewTreeConfirm}
          onCancel={() => setShowNewTreeModal(false)}
        />
      )}

      {/* ── Card ── */}
      <div
        onClick={() => data.onNodeClick?.(data)}
        style={{
          width: 220, border: cardBorder, borderRadius: 16,
          background: "#ffffff",
          boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
          overflow: "hidden", cursor: "pointer",
          transition: "box-shadow 0.15s, transform 0.15s",
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 6px 24px rgba(0,0,0,0.16)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.10)"; e.currentTarget.style.transform = "none"; }}
      >
        <div style={{ height: 6, background: lineageColor, width: "100%" }} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "12px 10px 10px", gap: 5 }}>

          <div style={{ position: "relative" }}>
            <img src={avatar} alt="avatar" style={{
              width: 56, height: 56, borderRadius: "50%",
              objectFit: "cover",
              border: `3px solid ${lineageColor}`,
              boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            }} />
            {data.is_lineage_holder && (
              <span style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", fontSize: 13 }} title="Lineage holder">👑</span>
            )}
          </div>

          <p style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", textAlign: "center", lineHeight: 1.3, margin: 0, maxWidth: 190, wordBreak: "break-word" }}>
            {data.label}
          </p>

          <div style={{ display: "flex", gap: 3, flexWrap: "wrap", justifyContent: "center" }}>
            <span style={{ background: societyBg, color: "#fff", fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 99 }}>
              {data.society}
            </span>
            <span style={{ background: genderColor, color: "#fff", fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 99 }}>
              {data.gender}
            </span>
            {data.marital_status && (
              <span style={{ background: "#f59e0b", color: "#fff", fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 99 }}>
                {data.marital_status}
              </span>
            )}
          </div>

          {data.is_cross_society && (
            <div style={{ background: "#fef3c7", border: "1px solid #fbbf24", borderRadius: 8, padding: "2px 8px", fontSize: 10, color: "#92400e", fontWeight: 600 }}>
              ⚡ Cross-Society
            </div>
          )}

          <ColorDots colors={data.lineageColors || []} />

          {data.is_cross_society && (
            <button
              onClick={handleNewTreeClick}
              disabled={newTreeLoading}
              style={{
                background: data.cross_society_tree_id ? "#16a34a" : "#f59e0b",
                color: "#fff", border: "none", borderRadius: 99,
                fontSize: 11, fontWeight: 600,
                padding: "5px 12px", cursor: "pointer",
                marginTop: 2, opacity: newTreeLoading ? 0.7 : 1,
              }}
            >
              {newTreeLoading ? "Creating…" : data.cross_society_tree_id ? "🌳 Open Tree" : "🌳 New Tree"}
            </button>
          )}

          {!data.is_cross_society && (
            <p style={{ fontSize: 10, color: "#94a3b8", margin: 0, fontStyle: "italic" }}>
              Click to add relations
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default CustomNode;
