import Modal from "react-modal";
import { useState } from "react";
import API from "../api/api";

Modal.setAppElement("#root");

const inputStyle = {
  width: "100%", border: "1px solid #e2e8f0",
  borderRadius: 10, padding: "10px 14px",
  fontSize: 14, marginBottom: 12,
  outline: "none", boxSizing: "border-box",
};

function AddSpouseModal({ isOpen, onClose, memberId, refreshTree }) {
  const [formData, setFormData] = useState({
    name: "",
    gender: "",
    society_type: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.gender || !formData.society_type) {
      alert("Please fill all fields.");
      return;
    }
    setLoading(true);
    try {
      await API.post("/tree/add-spouse", {
        member_id: memberId,
        ...formData,
      });
      refreshTree?.();
      onClose();
      setFormData({ name: "", gender: "", society_type: "" });
    } catch (err) {
      console.error(err);
      alert("Failed to add spouse.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      style={{
        content: {
          background: "#fff", borderRadius: 20,
          width: 440, maxWidth: "95vw",
          margin: "auto", padding: 32,
          border: "none", boxShadow: "0 8px 40px rgba(0,0,0,0.18)",
          top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          height: "fit-content",
        },
        overlay: {
          background: "rgba(0,0,0,0.45)",
          display: "flex", alignItems: "center", justifyContent: "center",
        },
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Add Spouse</h2>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}>✕</button>
      </div>

      <form onSubmit={handleSubmit}>
        <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
          Full Name *
        </label>
        <input
          type="text"
          name="name"
          placeholder="Spouse's name"
          value={formData.name}
          style={inputStyle}
          onChange={handleChange}
          required
        />

        <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
          Gender *
        </label>
        <select name="gender" value={formData.gender} style={inputStyle} onChange={handleChange} required>
          <option value="">Select Gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>

        <label style={{ fontSize: 12, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
          Society Type * <span style={{ color: "#94a3b8", fontWeight: 400 }}>(spouse's own society — independent of yours)</span>
        </label>
        <select name="society_type" value={formData.society_type} style={inputStyle} onChange={handleChange} required>
          <option value="">Select Society</option>
          <option value="PAT">Patriarchal (PAT) — Male carries lineage</option>
          <option value="MAT">Matriarchal (MAT) — Female carries lineage</option>
        </select>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%", background: "#e91e8c", color: "#fff",
            border: "none", borderRadius: 12, padding: "12px 0",
            fontSize: 14, fontWeight: 700, cursor: "pointer",
            marginTop: 4, opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? "Adding…" : "Add Spouse"}
        </button>
      </form>
    </Modal>
  );
}

export default AddSpouseModal;
