import { useState, useEffect } from "react";
import API from "../api/api";

// ─── Styles ────────────────────────────────────────────────────────────────
const S = {
  overlay: {
    position: "fixed", top: 0, right: 0, bottom: 0,
    width: 360,
    background: "#fff",
    boxShadow: "-4px 0 24px rgba(0,0,0,0.14)",
    display: "flex", flexDirection: "column",
    zIndex: 1000,
    fontFamily: "system-ui, sans-serif",
  },
  header: {
    padding: "18px 20px 14px",
    borderBottom: "1px solid #e2e8f0",
    display: "flex", alignItems: "center", justifyContent: "space-between",
  },
  body: { flex: 1, overflowY: "auto", padding: "16px 20px" },
  label: { fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 5 },
  input: {
    width: "100%", border: "1px solid #e2e8f0", borderRadius: 10,
    padding: "9px 12px", fontSize: 13, marginBottom: 12,
    outline: "none", boxSizing: "border-box", background: "#f8fafc",
  },
  select: {
    width: "100%", border: "1px solid #e2e8f0", borderRadius: 10,
    padding: "9px 12px", fontSize: 13, marginBottom: 12,
    outline: "none", boxSizing: "border-box", background: "#f8fafc",
    cursor: "pointer",
  },
  btn: (color) => ({
    width: "100%", background: color, color: "#fff",
    border: "none", borderRadius: 10, padding: "11px 0",
    fontSize: 14, fontWeight: 700, cursor: "pointer",
    marginTop: 4,
  }),
  relBtn: (color, active) => ({
    flex: 1, background: active ? color : "#f1f5f9",
    color: active ? "#fff" : "#475569",
    border: `2px solid ${active ? color : "#e2e8f0"}`,
    borderRadius: 12, padding: "10px 6px",
    fontSize: 12, fontWeight: 700, cursor: "pointer",
    textAlign: "center", transition: "all 0.15s",
  }),
};

const RELATION_COLORS = {
  parent:  "#7c3aed",
  sibling: "#0891b2",
  spouse:  "#e91e8c",
  child:   "#2563eb",
};

// ─── Which relations are allowed based on tree rules ────────────────────────
function getAllowedRelations(nodeData) {
  const { tree_society, gender, is_spouse, is_cross_society, is_lineage_holder } = nodeData;

  const allowed = [];

  // Parent — anyone can have a parent added (useful for extending upward)
  allowed.push("parent");

  // Sibling — only if this node has a parent (handled at submit time with error)
  allowed.push("sibling");

  // Spouse — lineage holders can add spouses; cross-society nodes cannot
  if (!is_cross_society) {
    if (tree_society === "PAT" && gender === "Male")   allowed.push("spouse");
    if (tree_society === "MAT" && gender === "Female") allowed.push("spouse");
  }

  // Child — same-society spouses can add children
  if (!is_cross_society) {
    if (tree_society === "PAT" && gender === "Female" && is_spouse) allowed.push("child");
    if (tree_society === "MAT" && gender === "Male"   && is_spouse) allowed.push("child");
  }

  return allowed;
}

const RELATION_LABELS = {
  parent:  { icon: "⬆️", label: "Parent"  },
  sibling: { icon: "↔️", label: "Sibling" },
  spouse:  { icon: "💍", label: "Spouse"  },
  child:   { icon: "⬇️", label: "Child"   },
};

// ─── Form field sets per relation ───────────────────────────────────────────
function RelationForm({ relation, nodeData, onSubmit, loading }) {
  const [form, setForm] = useState({
    name: "", gender: "", society_type: nodeData.society || "PAT",
    marital_status: "Unmarried", age: "", email: "",
    child_type: "Biological",
    parent_name: "", parent_gender: "Male",
    selected_mother_id: "",   // PAT: chosen existing spouse of parent
  });

  // Parent info fetched from backend for sibling form
  const [parentInfo, setParentInfo]   = useState(null);  // null = loading
  const [parentInfoDone, setParentInfoDone] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Fetch parent info when sibling form opens
  useEffect(() => {
    if (relation !== "sibling") return;
    setParentInfo(null);
    setParentInfoDone(false);
    API.get(`/tree/parent-info/${nodeData.member_id}`)
      .then(res => { setParentInfo(res.data); setParentInfoDone(true); })
      .catch(() => {
        setParentInfo({ has_parent: false, parent: null, parent_spouses: [] });
        setParentInfoDone(true);
      });
  }, [relation, nodeData.member_id]);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Block if sibling and parent exists but no mother/father selected yet
    if (relation === "sibling" && parentInfoDone && parentInfo?.has_parent) {
      if (!form.selected_mother_id) return; // red border already shows
      if (form.selected_mother_id === "__new__" && !form.parent_name.trim()) return;
    }
    if (relation === "sibling" && parentInfoDone && !parentInfo?.has_parent) {
      if (!form.parent_name.trim()) return;
    }
    onSubmit({ ...form, parentInfo });
  };

  // In PAT: lineage holder = Male, spouse role = Female → sibling's mother = spouse of father
  // In MAT: lineage holder = Female, spouse role = Male → sibling's father = spouse of mother
  const spouseRoleLabel = nodeData.tree_society === "PAT" ? "Mother" : "Father";
  const spouseRoleGender = nodeData.tree_society === "PAT" ? "Female" : "Male";

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 16 }}>

      {/* ── Sibling: parent / mother / father section — shown FIRST ── */}
      {relation === "sibling" && (
        <>
          {!parentInfoDone ? (
            <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 12 }}>⏳ Loading parent info…</p>
          ) : parentInfo?.has_parent ? (
            <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
              <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#0369a1" }}>
                👨‍👩‍👧 Select {spouseRoleLabel}
              </p>
              <p style={{ margin: "0 0 8px", fontSize: 11, color: "#64748b" }}>
                Parent: <strong>{parentInfo.parent?.name}</strong>
              </p>
              <label style={S.label}>{spouseRoleLabel} *</label>
              <select
                style={{ ...S.select, borderColor: !form.selected_mother_id ? "#f87171" : "#e2e8f0" }}
                value={form.selected_mother_id}
                onChange={e => set("selected_mother_id", e.target.value)}
              >
                <option value="">— Select {spouseRoleLabel} —</option>
                {(parentInfo.parent_spouses || [])
                  .filter(sp => sp.gender === spouseRoleGender)
                  .map(sp => (
                    <option key={sp.member_id} value={sp.member_id}>{sp.name}</option>
                  ))
                }
                <option value="__new__">+ Add New {spouseRoleLabel}</option>
              </select>
              {!form.selected_mother_id && (
                <p style={{ margin: "-8px 0 8px", fontSize: 11, color: "#ef4444" }}>
                  Please select a {spouseRoleLabel} to continue
                </p>
              )}
              {form.selected_mother_id === "__new__" && (
                <>
                  <label style={S.label}>New {spouseRoleLabel}'s Name *</label>
                  <input
                    style={S.input} value={form.parent_name}
                    placeholder={`e.g. Sunita Devi`}
                    onChange={e => set("parent_name", e.target.value)}
                  />
                </>
              )}
            </div>
          ) : (
            <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
              <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#0369a1" }}>
                📌 No parent found — create one
              </p>
              <label style={S.label}>Parent's Name *</label>
              <input
                style={{ ...S.input, marginBottom: 8 }}
                value={form.parent_name}
                placeholder="e.g. Ramesh Kumar"
                onChange={e => set("parent_name", e.target.value)}
              />
              <label style={S.label}>Parent's Gender</label>
              <select style={{ ...S.select, marginBottom: 0 }} value={form.parent_gender} onChange={e => set("parent_gender", e.target.value)}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          )}
        </>
      )}

      {/* Name */}
      <label style={S.label}>Full Name *</label>
      <input
        style={S.input} value={form.name} required
        placeholder={`${RELATION_LABELS[relation].label}'s name`}
        onChange={e => set("name", e.target.value)}
      />

      {/* Gender */}
      <label style={S.label}>Gender *</label>
      <select style={S.select} value={form.gender} required onChange={e => set("gender", e.target.value)}>
        <option value="">Select Gender</option>
        <option value="Male">Male</option>
        <option value="Female">Female</option>
      </select>

      {/* Society */}
      <label style={S.label}>
        Society Type *
        {relation === "spouse" && (
          <span style={{ color: "#94a3b8", fontWeight: 400, marginLeft: 6 }}>(spouse's own — can differ)</span>
        )}
      </label>
      <select style={S.select} value={form.society_type} required onChange={e => set("society_type", e.target.value)}>
        <option value="PAT">Patriarchal (PAT)</option>
        <option value="MAT">Matriarchal (MAT)</option>
      </select>

      {/* Marital status */}
      <label style={S.label}>Marital Status</label>
      <select style={S.select} value={form.marital_status} onChange={e => set("marital_status", e.target.value)}>
        <option value="Unmarried">Unmarried</option>
        <option value="Married">Married</option>
        <option value="Divorced">Divorced</option>
        <option value="Widowed">Widowed</option>
      </select>

      {/* Child/Sibling extra fields */}
      {(relation === "child" || relation === "sibling") && (
        <>
          <label style={S.label}>Age</label>
          <input style={S.input} type="number" value={form.age} placeholder="Age" min={0} onChange={e => set("age", e.target.value)} />
          <label style={S.label}>Email</label>
          <input style={S.input} type="email" value={form.email} placeholder="Email (optional)" onChange={e => set("email", e.target.value)} />
          <label style={S.label}>Child Type</label>
          <select style={S.select} value={form.child_type} onChange={e => set("child_type", e.target.value)}>
            <option value="Biological">Biological</option>
            <option value="Adopted">Adopted</option>
          </select>
        </>
      )}

      <button type="submit" disabled={loading} style={S.btn(RELATION_COLORS[relation])}>
        {loading ? "Adding…" : `Add ${RELATION_LABELS[relation].label}`}
      </button>
    </form>
  );
}

// ─── Main panel ─────────────────────────────────────────────────────────────
export default function RelationPanel({ selectedNode, onClose, refreshTree }) {
  const [activeRelation, setActiveRelation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Clear everything when a different node is selected
  useEffect(() => {
    setActiveRelation(null);
    setError("");
    setSuccess("");
  }, [selectedNode?.data?.member_id]);

  if (!selectedNode) return null;

  const { data } = selectedNode;
  const allowed = getAllowedRelations(data);

  const genderColor = data.gender === "Male" ? "#3b82f6" : data.gender === "Female" ? "#ec4899" : "#94a3b8";
  const lineageColor = data.lineageColors?.length
    ? data.lineageColors[data.lineageColors.length - 1]
    : "#94a3b8";

  const handleSubmit = async (form) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (activeRelation === "spouse") {
        await API.post("/tree/add-spouse", {
          member_id:    data.member_id,
          name:         form.name,
          gender:       form.gender,
          society_type: form.society_type,
        });

      } else if (activeRelation === "child") {
        await API.post("/tree/add-child", {
          parent_id:      data.member_id,
          name:           form.name,
          gender:         form.gender,
          age:            parseInt(form.age) || 0,
          email:          form.email || "",
          child_type:     form.child_type,
          marital_status: form.marital_status,
        });

      } else if (activeRelation === "parent") {
        await API.post("/tree/add-parent", {
          member_id:      data.member_id,
          tree_id:        data.tree_id,        // needed to update HAS_ROOT if member is root
          name:           form.name,
          gender:         form.gender,
          society_type:   form.society_type,
          marital_status: form.marital_status,
        });

      } else if (activeRelation === "sibling") {
        const hasParent       = form.parentInfo?.has_parent;
        const selectedSpouse  = form.selected_mother_id;
        const newSpouseName   = form.selected_mother_id === "__new__" ? form.parent_name : null;

        await API.post("/tree/add-sibling", {
          member_id:          data.member_id,
          tree_id:            data.tree_id,
          name:               form.name,
          gender:             form.gender,
          society_type:       form.society_type,
          marital_status:     form.marital_status,
          age:                parseInt(form.age) || 0,
          email:              form.email || "",
          child_type:         form.child_type,
          selected_spouse_id: (hasParent && selectedSpouse && selectedSpouse !== "__new__") ? selectedSpouse : null,
          new_spouse_name:    (hasParent && selectedSpouse === "__new__") ? newSpouseName : null,
          parent_name:        !hasParent ? form.parent_name : null,
          parent_gender:      !hasParent ? form.parent_gender : null,
        });
      }

      setSuccess(`${RELATION_LABELS[activeRelation].label} added successfully!`);
      setActiveRelation(null);
      // Re-fetch the tree to show the new node
      refreshTree();
      setTimeout(() => setSuccess(""), 2000);

    } catch (err) {
      console.error("Add relation error:", err);
      console.error("Response:", err.response?.data);
      setError(err.response?.data?.detail || err.message || "Failed to add. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={S.overlay}>
      {/* ── Header ── */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: lineageColor, display: "flex",
            alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ color: "#fff", fontSize: 14, fontWeight: 800 }}>
              {data.label?.[0]?.toUpperCase()}
            </span>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
              {data.label}
            </p>
            <p style={{ margin: 0, fontSize: 11, color: "#64748b" }}>
              {data.gender} · {data.society} · {data.marital_status || "Unmarried"}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
        >
          ✕
        </button>
      </div>

      {/* ── Body ── */}
      <div style={S.body}>

        {/* Relation picker */}
        <p style={{ fontSize: 12, fontWeight: 700, color: "#475569", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Add a Relation
        </p>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {Object.keys(RELATION_LABELS).map(rel => {
            const isAllowed = allowed.includes(rel);
            const isActive  = activeRelation === rel;
            return (
              <button
                key={rel}
                disabled={!isAllowed}
                onClick={() => {
                  setActiveRelation(isActive ? null : rel);
                  setError("");
                  setSuccess("");
                }}
                style={{
                  ...S.relBtn(RELATION_COLORS[rel], isActive),
                  opacity: isAllowed ? 1 : 0.35,
                  cursor:  isAllowed ? "pointer" : "not-allowed",
                }}
              >
                <div style={{ fontSize: 18 }}>{RELATION_LABELS[rel].icon}</div>
                <div>{RELATION_LABELS[rel].label}</div>
              </button>
            );
          })}
        </div>

        {/* Why some are disabled */}
        {allowed.length < 4 && (
          <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 12px" }}>
            {data.is_cross_society
              ? "⚡ Cross-society spouse: Spouse & Child actions are in their own tree."
              : !allowed.includes("child")
              ? "ℹ️ Child can only be added by the spouse in this tree type."
              : ""}
          </p>
        )}

        {/* Success */}
        {success && (
          <div style={{
            background: "#dcfce7", border: "1px solid #86efac",
            borderRadius: 10, padding: "10px 14px",
            fontSize: 13, color: "#166534", fontWeight: 600, marginBottom: 12,
          }}>
            ✓ {success}
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background: "#fee2e2", border: "1px solid #fca5a5",
            borderRadius: 10, padding: "10px 14px",
            fontSize: 13, color: "#991b1b", marginBottom: 12,
          }}>
            ✗ {error}
          </div>
        )}

        {/* Form */}
        {activeRelation && (
          <div style={{
            background: "#f8fafc",
            border: `1px solid ${RELATION_COLORS[activeRelation]}33`,
            borderRadius: 14, padding: "14px 16px",
          }}>
            <p style={{
              margin: "0 0 2px",
              fontSize: 14, fontWeight: 800,
              color: RELATION_COLORS[activeRelation],
            }}>
              {RELATION_LABELS[activeRelation].icon} Add {RELATION_LABELS[activeRelation].label}
            </p>
            <p style={{ margin: "0 0 8px", fontSize: 11, color: "#64748b" }}>
              {activeRelation === "parent"  && "Adding a parent above the selected person."}
              {activeRelation === "sibling" && "Adding a sibling under the same parent."}
              {activeRelation === "spouse"  && "Adding a spouse linked to the selected person."}
              {activeRelation === "child"   && "Adding a child below the selected person."}
            </p>
            <RelationForm
              relation={activeRelation}
              nodeData={data}
              onSubmit={handleSubmit}
              loading={loading}
            />
          </div>
        )}

        {!activeRelation && (
          <p style={{ fontSize: 12, color: "#94a3b8", textAlign: "center", marginTop: 24 }}>
            Select a relation type above to add a family member.
          </p>
        )}
      </div>
    </div>
  );
}
