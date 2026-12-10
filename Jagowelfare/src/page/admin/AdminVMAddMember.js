import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { generateMemberCredentials } from "../../utils/virtualMemberUtils";
import PremiumMemberCard from "../../component/VirtualMember/PremiumMemberCard";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const AdminVMAddMember = () => {
  const [form, setForm] = useState({
    member_name: "",
    blood_group: "O+",
    phone: "",
    email: "",
    is_active: true,
  });
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [createdMember, setCreatedMember] = useState(null);
  const [previewMember, setPreviewMember] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("vm_members")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setMembers(data || []);
    } catch (err) {
      console.error("Error fetching virtual members:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const resetForm = () => {
    setForm({
      member_name: "",
      blood_group: "O+",
      phone: "",
      email: "",
      is_active: true,
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.member_name.trim() || !form.phone.trim()) {
      alert("Please enter Member Name and Phone Number.");
      return;
    }

    setSaving(true);
    setCreatedMember(null);

    try {
      if (editingId) {
        const { error } = await supabase
          .from("vm_members")
          .update({
            member_name: form.member_name.trim(),
            blood_group: form.blood_group,
            phone: form.phone.trim(),
            email: form.email.trim(),
            is_active: form.is_active,
          })
          .eq("id", editingId);
        if (error) throw error;
        alert("Virtual Member updated successfully!");
        resetForm();
      } else {
        const creds = generateMemberCredentials();
        const { data, error } = await supabase
          .from("vm_members")
          .insert([
            {
              member_name: form.member_name.trim(),
              blood_group: form.blood_group,
              phone: form.phone.trim(),
              email: form.email.trim(),
              is_active: form.is_active,
              user_id: creds.user_id,
              password: creds.password,
              member_code: creds.member_code,
            },
          ])
          .select()
          .single();

        if (error) throw error;
        setCreatedMember(data);
        resetForm();
      }
      fetchMembers();
    } catch (err) {
      console.error("Error saving member:", err);
      alert("Failed to save member: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (m) => {
    setEditingId(m.id);
    setCreatedMember(null);
    setForm({
      member_name: m.member_name || "",
      blood_group: m.blood_group || "O+",
      phone: m.phone || "",
      email: m.email || "",
      is_active: m.is_active !== false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (m) => {
    try {
      const { error } = await supabase
        .from("vm_members")
        .update({ is_active: !m.is_active })
        .eq("id", m.id);
      if (error) throw error;
      fetchMembers();
    } catch (err) {
      alert("Error updating member status: " + err.message);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete virtual member "${name}" and their usage history?`)) return;
    try {
      const { error } = await supabase.from("vm_members").delete().eq("id", id);
      if (error) throw error;
      fetchMembers();
    } catch (err) {
      alert("Error deleting member: " + err.message);
    }
  };

  const copyText = (text) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const filtered = members.filter((m) => {
    const q = searchTerm.toLowerCase();
    return (
      (m.member_name || "").toLowerCase().includes(q) ||
      (m.phone || "").toLowerCase().includes(q) ||
      (m.blood_group || "").toLowerCase().includes(q) ||
      (m.user_id || "").toLowerCase().includes(q) ||
      (m.member_code || "").toLowerCase().includes(q)
    );
  });

  const inputStyle = {
    width: "100%",
    padding: "12px 15px",
    borderRadius: "10px",
    border: "1px solid #ddd",
    fontSize: "14px",
    backgroundColor: "#fafafa",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "700",
    fontSize: "13px",
    color: "#333",
    marginBottom: "6px",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
      {/* Add / Edit Member Form */}
      <div
        style={{
          backgroundColor: "#fff",
          padding: "32px",
          borderRadius: "20px",
          boxShadow: "0 10px 35px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h4 style={{ margin: 0, fontWeight: "800", color: "#222" }}>
              {editingId ? "Edit Virtual Member" : "Add New Virtual Member"}
            </h4>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
              Each member gets a unique Premium Virtual Card with QR code, User ID & Password.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontWeight: "600" }}
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "18px" }}>
            <div>
              <label style={labelStyle}>Member Full Name *</label>
              <input
                type="text"
                placeholder="e.g., Rajesh Jain"
                value={form.member_name}
                onChange={(e) => setForm({ ...form, member_name: e.target.value })}
                style={inputStyle}
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Blood Group *</label>
              <select
                value={form.blood_group}
                onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                style={inputStyle}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Phone Number *</label>
              <input
                type="tel"
                placeholder="e.g., 9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                style={inputStyle}
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Email (Optional)</label>
              <input
                type="email"
                placeholder="e.g., member@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginTop: "18px", display: "flex", alignItems: "center", gap: "10px" }}>
            <input
              type="checkbox"
              id="memberActive"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              style={{ width: "18px", height: "18px", cursor: "pointer" }}
            />
            <label htmlFor="memberActive" style={{ margin: 0, fontWeight: "700", fontSize: "14px", color: "#333", cursor: "pointer" }}>
              Active Member (eligible for all active company offers)
            </label>
          </div>

          <div style={{ marginTop: "24px" }}>
            <button
              type="submit"
              disabled={saving}
              className="btn btn_theme"
              style={{ padding: "12px 32px", borderRadius: "10px", fontWeight: "700", fontSize: "15px" }}
            >
              {saving ? "Generating..." : editingId ? "Update Member" : "Add Member & Generate Premium Card"}
            </button>
          </div>
        </form>

        {/* Newly Created Member Card & Credentials */}
        {createdMember && (
          <div
            style={{
              marginTop: "30px",
              padding: "28px",
              borderRadius: "18px",
              background: "linear-gradient(135deg, #faf8f2 0%, #f3efe4 100%)",
              border: "1px solid #e2d19e",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h5 style={{ margin: 0, color: "#166534", fontWeight: "800" }}>
                  <i className="fas fa-check-circle" style={{ marginRight: "8px" }}></i>
                  Virtual Member Created Successfully!
                </h5>
                <div style={{ marginTop: "8px", display: "flex", gap: "20px", flexWrap: "wrap", fontSize: "14px" }}>
                  <span>
                    <strong>User ID:</strong> <code style={{ fontSize: "15px", fontWeight: "800", color: "#111" }}>{createdMember.user_id}</code>
                  </span>
                  <span>
                    <strong>Password:</strong> <code style={{ fontSize: "15px", fontWeight: "800", color: "#111" }}>{createdMember.password}</code>
                  </span>
                  <span>
                    <strong>Portal:</strong> <code>/virtual-member</code>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `JYF Virtual Member Card\nName: ${createdMember.member_name}\nPortal: ${window.location.origin}/virtual-member\nUser ID: ${createdMember.user_id}\nPassword: ${createdMember.password}`
                  )
                }
                style={{
                  background: "#166534",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontWeight: "700",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                <i className="fas fa-copy" style={{ marginRight: "6px" }}></i>
                Copy Login Details
              </button>
            </div>

            <PremiumMemberCard member={createdMember} showActions={true} />
          </div>
        )}
      </div>

      {/* Existing Virtual Members List */}
      <div
        style={{
          backgroundColor: "#fff",
          padding: "30px",
          borderRadius: "20px",
          boxShadow: "0 10px 35px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
          <h4 style={{ margin: 0, fontWeight: "800", color: "#222" }}>
            All Virtual Members ({members.length})
          </h4>
          <input
            type="text"
            placeholder="Search name, phone, blood group, ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...inputStyle, maxWidth: "300px", padding: "9px 14px" }}
          />
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "720px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Member</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Blood Group</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Phone</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Card / User ID</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Status</th>
                <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#888" }}>Loading members...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#888" }}>No virtual members yet. Add your first member above.</td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                    <td style={{ padding: "14px" }}>
                      <div style={{ fontWeight: "700", color: "#222", fontSize: "15px" }}>{m.member_name}</div>
                      {m.email && <div style={{ fontSize: "12px", color: "#777" }}>{m.email}</div>}
                    </td>
                    <td style={{ padding: "14px" }}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "8px",
                          background: "#fef2f2",
                          color: "#ca1e14",
                          fontWeight: "800",
                          fontSize: "13px",
                          border: "1px solid #fecaca",
                        }}
                      >
                        {m.blood_group}
                      </span>
                    </td>
                    <td style={{ padding: "14px", fontWeight: "600", color: "#333" }}>{m.phone}</td>
                    <td style={{ padding: "14px" }}>
                      <div style={{ fontFamily: "monospace", fontWeight: "700", color: "#111", fontSize: "13px" }}>{m.user_id}</div>
                      <div style={{ fontFamily: "monospace", fontSize: "11px", color: "#777" }}>{m.member_code}</div>
                    </td>
                    <td style={{ padding: "14px" }}>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(m)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: "999px",
                          border: "none",
                          fontSize: "12px",
                          fontWeight: "700",
                          cursor: "pointer",
                          backgroundColor: m.is_active ? "#dcfce7" : "#fee2e2",
                          color: m.is_active ? "#166534" : "#991b1b",
                        }}
                      >
                        {m.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td style={{ padding: "14px", textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", alignItems: "center" }}>
                        <button
                          type="button"
                          onClick={() => setPreviewMember(m)}
                          style={{
                            background: "#1c1f26",
                            color: "#f5dc8f",
                            border: "1px solid #d4af37",
                            borderRadius: "8px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          <i className="fas fa-id-card" style={{ marginRight: "5px" }}></i>
                          Card
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(m)}
                          title="Edit"
                          style={{ background: "none", border: "none", color: "#f39c12", cursor: "pointer", fontSize: "16px" }}
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(m.id, m.member_name)}
                          title="Delete"
                          style={{ background: "none", border: "none", color: "#ca1e14", cursor: "pointer", fontSize: "16px" }}
                        >
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card Preview Modal */}
      {previewMember && (
        <div
          onClick={() => setPreviewMember(null)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "#fff",
              borderRadius: "24px",
              padding: "28px",
              maxWidth: "580px",
              width: "100%",
              position: "relative",
              maxHeight: "95vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
              <h5 style={{ margin: 0, fontWeight: "800", color: "#222" }}>Virtual Member Card</h5>
              <button
                type="button"
                onClick={() => setPreviewMember(null)}
                style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#666" }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <PremiumMemberCard member={previewMember} showActions={true} />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVMAddMember;
