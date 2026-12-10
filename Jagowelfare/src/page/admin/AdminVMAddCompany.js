import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { generateCompanyCredentials } from "../../utils/virtualMemberUtils";

const CATEGORIES = [
  "Healthcare & Medical",
  "Food & Dining",
  "Retail & Shopping",
  "Education & Coaching",
  "Travel & Hospitality",
  "Wellness & Fitness",
  "Services",
  "General",
];

const AdminVMAddCompany = () => {
  const [form, setForm] = useState({
    company_name: "",
    offer_title: "",
    offer_description: "",
    category: "General",
    contact_phone: "",
    address: "",
    is_active: true,
  });
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [createdCreds, setCreatedCreds] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("vm_companies")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setCompanies(data || []);
    } catch (err) {
      console.error("Error fetching companies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const resetForm = () => {
    setForm({
      company_name: "",
      offer_title: "",
      offer_description: "",
      category: "General",
      contact_phone: "",
      address: "",
      is_active: true,
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company_name.trim() || !form.offer_title.trim()) {
      alert("Please enter Company Name and Offer Title.");
      return;
    }

    setSaving(true);
    setCreatedCreds(null);

    try {
      if (editingId) {
        const { error } = await supabase
          .from("vm_companies")
          .update({
            company_name: form.company_name.trim(),
            offer_title: form.offer_title.trim(),
            offer_description: form.offer_description.trim(),
            category: form.category,
            contact_phone: form.contact_phone.trim(),
            address: form.address.trim(),
            is_active: form.is_active,
          })
          .eq("id", editingId);
        if (error) throw error;
        alert("Company & offer updated successfully!");
        resetForm();
      } else {
        const creds = generateCompanyCredentials();
        const { data, error } = await supabase
          .from("vm_companies")
          .insert([
            {
              company_name: form.company_name.trim(),
              offer_title: form.offer_title.trim(),
              offer_description: form.offer_description.trim(),
              category: form.category,
              contact_phone: form.contact_phone.trim(),
              address: form.address.trim(),
              is_active: form.is_active,
              user_id: creds.user_id,
              password: creds.password,
            },
          ])
          .select()
          .single();

        if (error) throw error;
        setCreatedCreds(data);
        resetForm();
      }
      fetchCompanies();
    } catch (err) {
      console.error("Error saving company:", err);
      alert("Failed to save company: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (comp) => {
    setEditingId(comp.id);
    setCreatedCreds(null);
    setForm({
      company_name: comp.company_name || "",
      offer_title: comp.offer_title || "",
      offer_description: comp.offer_description || "",
      category: comp.category || "General",
      contact_phone: comp.contact_phone || "",
      address: comp.address || "",
      is_active: comp.is_active !== false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (comp) => {
    try {
      const { error } = await supabase
        .from("vm_companies")
        .update({ is_active: !comp.is_active })
        .eq("id", comp.id);
      if (error) throw error;
      fetchCompanies();
    } catch (err) {
      alert("Error updating status: " + err.message);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete company "${name}" and all its usage logs?`)) return;
    try {
      const { error } = await supabase.from("vm_companies").delete().eq("id", id);
      if (error) throw error;
      fetchCompanies();
    } catch (err) {
      alert("Error deleting company: " + err.message);
    }
  };

  const copyText = (text) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const filtered = companies.filter((c) => {
    const q = searchTerm.toLowerCase();
    return (
      (c.company_name || "").toLowerCase().includes(q) ||
      (c.offer_title || "").toLowerCase().includes(q) ||
      (c.user_id || "").toLowerCase().includes(q) ||
      (c.category || "").toLowerCase().includes(q)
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
      {/* Add / Edit Company Form */}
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
              {editingId ? "Edit Partner Company & Offer" : "Add Partner Company & Offer"}
            </h4>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
              Add a company and their active offer/scheme. A unique Company User ID & Password will be auto-generated.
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "18px" }}>
            <div>
              <label style={labelStyle}>Company Name *</label>
              <input
                type="text"
                placeholder="e.g., Wellness Diagnostics / Jain Sweets"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                style={inputStyle}
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Offer / Scheme Highlight *</label>
              <input
                type="text"
                placeholder="e.g., Flat 20% Off on All Lab Tests"
                value={form.offer_title}
                onChange={(e) => setForm({ ...form, offer_title: e.target.value })}
                style={inputStyle}
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                style={inputStyle}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Contact Phone</label>
              <input
                type="text"
                placeholder="e.g., 9876543210"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginTop: "18px" }}>
            <label style={labelStyle}>Offer Description / Terms</label>
            <textarea
              rows={3}
              placeholder="Describe offer details, validity, terms & conditions shown to Virtual Members..."
              value={form.offer_description}
              onChange={(e) => setForm({ ...form, offer_description: e.target.value })}
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </div>

          <div style={{ marginTop: "18px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "18px", alignItems: "center" }}>
            <div>
              <label style={labelStyle}>Address / Location</label>
              <input
                type="text"
                placeholder="e.g., Mulund West, Mumbai"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingTop: "20px" }}>
              <input
                type="checkbox"
                id="compActive"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                style={{ width: "18px", height: "18px", cursor: "pointer" }}
              />
              <label htmlFor="compActive" style={{ margin: 0, fontWeight: "700", fontSize: "14px", color: "#333", cursor: "pointer" }}>
                Scheme Active (visible to all Virtual Members)
              </label>
            </div>
          </div>

          <div style={{ marginTop: "24px" }}>
            <button
              type="submit"
              disabled={saving}
              className="btn btn_theme"
              style={{ padding: "12px 32px", borderRadius: "10px", fontWeight: "700", fontSize: "15px" }}
            >
              {saving ? "Saving..." : editingId ? "Update Company & Offer" : "Add Company & Generate ID/Pass"}
            </button>
          </div>
        </form>

        {/* Newly Generated Company Credentials Banner */}
        {createdCreds && (
          <div
            style={{
              marginTop: "24px",
              padding: "20px 24px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
              border: "1px solid #86efac",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h5 style={{ margin: 0, color: "#166534", fontWeight: "800" }}>
                  <i className="fas fa-check-circle" style={{ marginRight: "8px" }}></i>
                  Company Added & Credentials Generated!
                </h5>
                <p style={{ margin: "6px 0 0", color: "#15803d", fontSize: "14px" }}>
                  <strong>{createdCreds.company_name}</strong> can login at <code>/company-portal</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `Company: ${createdCreds.company_name}\nPortal: ${window.location.origin}/company-portal\nUser ID: ${createdCreds.user_id}\nPassword: ${createdCreds.password}`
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
                Copy Credentials
              </button>
            </div>
            <div style={{ display: "flex", gap: "24px", marginTop: "14px", flexWrap: "wrap" }}>
              <div>
                <span style={{ fontSize: "12px", color: "#166534", fontWeight: "600" }}>Company User ID:</span>
                <div style={{ fontSize: "18px", fontWeight: "900", fontFamily: "monospace", color: "#111" }}>
                  {createdCreds.user_id}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "#166534", fontWeight: "600" }}>Password:</span>
                <div style={{ fontSize: "18px", fontWeight: "900", fontFamily: "monospace", color: "#111" }}>
                  {createdCreds.password}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Existing Companies & Offers Table */}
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
            Partner Companies & Offers ({companies.length})
          </h4>
          <input
            type="text"
            placeholder="Search company, offer, ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...inputStyle, maxWidth: "280px", padding: "9px 14px" }}
          />
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "700px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Company</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Offer / Scheme</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Company ID</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Status</th>
                <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ padding: "30px", textAlign: "center", color: "#888" }}>Loading companies...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: "30px", textAlign: "center", color: "#888" }}>No companies found. Add your first partner company above.</td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                    <td style={{ padding: "14px" }}>
                      <div style={{ fontWeight: "700", color: "#222", fontSize: "15px" }}>{c.company_name}</div>
                      <div style={{ fontSize: "12px", color: "#777" }}>
                        {c.category} {c.contact_phone ? `• ${c.contact_phone}` : ""}
                      </div>
                    </td>
                    <td style={{ padding: "14px" }}>
                      <div style={{ fontWeight: "700", color: "#ca1e14", fontSize: "14px" }}>{c.offer_title}</div>
                      {c.offer_description && (
                        <div style={{ fontSize: "12px", color: "#666", marginTop: "2px", maxWidth: "300px" }}>{c.offer_description}</div>
                      )}
                    </td>
                    <td style={{ padding: "14px", fontFamily: "monospace", fontWeight: "700", color: "#333" }}>{c.user_id}</td>
                    <td style={{ padding: "14px" }}>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: "999px",
                          border: "none",
                          fontSize: "12px",
                          fontWeight: "700",
                          cursor: "pointer",
                          backgroundColor: c.is_active ? "#dcfce7" : "#fee2e2",
                          color: c.is_active ? "#166534" : "#991b1b",
                        }}
                      >
                        {c.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td style={{ padding: "14px", textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          onClick={() => handleEdit(c)}
                          title="Edit"
                          style={{ background: "none", border: "none", color: "#f39c12", cursor: "pointer", fontSize: "16px" }}
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id, c.company_name)}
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
    </div>
  );
};

export default AdminVMAddCompany;
