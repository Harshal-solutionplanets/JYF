import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import PremiumMemberCard from "../../component/VirtualMember/PremiumMemberCard";

const AdminVMCredentials = () => {
  const [activeTab, setActiveTab] = useState("companies"); // "companies" | "members"
  const [companies, setCompanies] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showPasswords, setShowPasswords] = useState({});
  const [previewMember, setPreviewMember] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [{ data: compData }, { data: memData }] = await Promise.all([
        supabase.from("vm_companies").select("*").order("created_at", { ascending: false }),
        supabase.from("vm_members").select("*").order("created_at", { ascending: false }),
      ]);
      setCompanies(compData || []);
      setMembers(memData || []);
    } catch (err) {
      console.error("Error fetching credentials:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const togglePassword = (id) => {
    setShowPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyText = (text, label = "Credentials") => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
  };

  const q = searchTerm.toLowerCase();

  const filteredCompanies = companies.filter(
    (c) =>
      (c.company_name || "").toLowerCase().includes(q) ||
      (c.user_id || "").toLowerCase().includes(q) ||
      (c.offer_title || "").toLowerCase().includes(q)
  );

  const filteredMembers = members.filter(
    (m) =>
      (m.member_name || "").toLowerCase().includes(q) ||
      (m.user_id || "").toLowerCase().includes(q) ||
      (m.phone || "").toLowerCase().includes(q) ||
      (m.member_code || "").toLowerCase().includes(q)
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Portal Quick Links Banner */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "18px",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #1b1f2a 0%, #2b2214 100%)",
            color: "#fff",
            padding: "22px 24px",
            borderRadius: "18px",
            border: "1px solid #d4af37",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", color: "#f3d98b", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px" }}>
              Company / Partner Portal
            </div>
            <div style={{ fontSize: "14px", color: "#ddd", marginTop: "4px" }}>
              <code>{window.location.origin}/company-portal</code>
            </div>
          </div>
          <a
            href="/company-portal"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              background: "#d4af37",
              color: "#111",
              padding: "8px 16px",
              borderRadius: "8px",
              fontWeight: "800",
              fontSize: "13px",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Open Portal <i className="fas fa-external-link-alt" style={{ marginLeft: "5px" }}></i>
          </a>
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #2b0f0e 0%, #5a1512 100%)",
            color: "#fff",
            padding: "22px 24px",
            borderRadius: "18px",
            border: "1px solid rgba(255,255,255,0.2)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", color: "#ffd5d2", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px" }}>
              Virtual Member Portal
            </div>
            <div style={{ fontSize: "14px", color: "#eee", marginTop: "4px" }}>
              <code>{window.location.origin}/virtual-member</code>
            </div>
          </div>
          <a
            href="/virtual-member"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              background: "#fff",
              color: "#ca1e14",
              padding: "8px 16px",
              borderRadius: "8px",
              fontWeight: "800",
              fontSize: "13px",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Open Portal <i className="fas fa-external-link-alt" style={{ marginLeft: "5px" }}></i>
          </a>
        </div>
      </div>

      {/* Main Card with 2 Separate Sections: Company ID/Pass & Member ID/Pass */}
      <div
        style={{
          backgroundColor: "#fff",
          padding: "30px",
          borderRadius: "20px",
          boxShadow: "0 10px 35px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "24px",
            borderBottom: "1px solid #eee",
            paddingBottom: "18px",
          }}
        >
          {/* Toggle Tabs */}
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                setActiveTab("companies");
                setSearchTerm("");
              }}
              style={{
                padding: "11px 22px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                fontWeight: "800",
                fontSize: "14px",
                backgroundColor: activeTab === "companies" ? "#ca1e14" : "#f3f4f6",
                color: activeTab === "companies" ? "#fff" : "#444",
                transition: "0.2s",
              }}
            >
              <i className="fas fa-building" style={{ marginRight: "8px" }}></i>
              Company ID & Pass ({companies.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("members");
                setSearchTerm("");
              }}
              style={{
                padding: "11px 22px",
                borderRadius: "10px",
                border: "none",
                cursor: "pointer",
                fontWeight: "800",
                fontSize: "14px",
                backgroundColor: activeTab === "members" ? "#ca1e14" : "#f3f4f6",
                color: activeTab === "members" ? "#fff" : "#444",
                transition: "0.2s",
              }}
            >
              <i className="fas fa-id-badge" style={{ marginRight: "8px" }}></i>
              User / Member ID & Pass ({members.length})
            </button>
          </div>

          <input
            type="text"
            placeholder={activeTab === "companies" ? "Search company or ID..." : "Search member, phone, ID..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              padding: "10px 15px",
              borderRadius: "10px",
              border: "1px solid #ddd",
              fontSize: "14px",
              minWidth: "240px",
              backgroundColor: "#fafafa",
            }}
          />
        </div>

        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", color: "#888" }}>Loading credentials...</div>
        ) : activeTab === "companies" ? (
          /* SECTION 1: COMPANY ID & PASS */
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "700px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Company Name</th>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Offer</th>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Company User ID</th>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Password</th>
                  <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Copy</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: "30px", textAlign: "center", color: "#888" }}>
                      No companies added yet.
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                      <td style={{ padding: "14px", fontWeight: "700", color: "#222" }}>
                        {c.company_name}
                        <span
                          style={{
                            marginLeft: "8px",
                            fontSize: "11px",
                            padding: "2px 8px",
                            borderRadius: "999px",
                            background: c.is_active ? "#dcfce7" : "#fee2e2",
                            color: c.is_active ? "#166534" : "#991b1b",
                          }}
                        >
                          {c.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td style={{ padding: "14px", fontSize: "13px", color: "#555" }}>{c.offer_title}</td>
                      <td style={{ padding: "14px", fontFamily: "monospace", fontWeight: "800", fontSize: "14px", color: "#111" }}>
                        {c.user_id}
                      </td>
                      <td style={{ padding: "14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <code style={{ fontSize: "14px", fontWeight: "700", color: "#ca1e14" }}>
                            {showPasswords[c.id] ? c.password : "••••••••"}
                          </code>
                          <button
                            type="button"
                            onClick={() => togglePassword(c.id)}
                            style={{ background: "none", border: "none", color: "#666", cursor: "pointer" }}
                            title={showPasswords[c.id] ? "Hide" : "Show"}
                          >
                            <i className={`fas fa-eye${showPasswords[c.id] ? "-slash" : ""}`}></i>
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: "14px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `JYF Partner Company Login\nCompany: ${c.company_name}\nPortal: ${window.location.origin}/company-portal\nUser ID: ${c.user_id}\nPassword: ${c.password}`,
                              c.company_name
                            )
                          }
                          style={{
                            background: "#f3f4f6",
                            border: "1px solid #ddd",
                            borderRadius: "8px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            fontWeight: "700",
                            cursor: "pointer",
                            color: "#222",
                          }}
                        >
                          <i className="fas fa-copy" style={{ marginRight: "5px" }}></i>
                          Copy
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* SECTION 2: MEMBER / USER ID & PASS */
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "750px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Member Name</th>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Phone & Blood</th>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Member User ID</th>
                  <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Password</th>
                  <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: "30px", textAlign: "center", color: "#888" }}>
                      No virtual members added yet.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => (
                    <tr key={m.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                      <td style={{ padding: "14px" }}>
                        <div style={{ fontWeight: "700", color: "#222" }}>{m.member_name}</div>
                        <div style={{ fontSize: "11px", fontFamily: "monospace", color: "#777" }}>{m.member_code}</div>
                      </td>
                      <td style={{ padding: "14px", fontSize: "13px", color: "#444" }}>
                        <div>{m.phone}</div>
                        <span style={{ fontWeight: "800", color: "#ca1e14", fontSize: "12px" }}>{m.blood_group}</span>
                      </td>
                      <td style={{ padding: "14px", fontFamily: "monospace", fontWeight: "800", fontSize: "14px", color: "#111" }}>
                        {m.user_id}
                      </td>
                      <td style={{ padding: "14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <code style={{ fontSize: "14px", fontWeight: "700", color: "#ca1e14" }}>
                            {showPasswords[m.id] ? m.password : "••••••••"}
                          </code>
                          <button
                            type="button"
                            onClick={() => togglePassword(m.id)}
                            style={{ background: "none", border: "none", color: "#666", cursor: "pointer" }}
                            title={showPasswords[m.id] ? "Hide" : "Show"}
                          >
                            <i className={`fas fa-eye${showPasswords[m.id] ? "-slash" : ""}`}></i>
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: "14px", textAlign: "right" }}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            onClick={() => setPreviewMember(m)}
                            style={{
                              background: "#1c1f26",
                              color: "#f5dc8f",
                              border: "1px solid #d4af37",
                              borderRadius: "8px",
                              padding: "6px 10px",
                              fontSize: "12px",
                              fontWeight: "700",
                              cursor: "pointer",
                            }}
                          >
                            <i className="fas fa-id-card"></i> Card
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                `JYF Virtual Member Login\nName: ${m.member_name}\nPortal: ${window.location.origin}/virtual-member\nUser ID: ${m.user_id}\nPassword: ${m.password}`,
                                m.member_name
                              )
                            }
                            style={{
                              background: "#f3f4f6",
                              border: "1px solid #ddd",
                              borderRadius: "8px",
                              padding: "6px 12px",
                              fontSize: "12px",
                              fontWeight: "700",
                              cursor: "pointer",
                              color: "#222",
                            }}
                          >
                            <i className="fas fa-copy" style={{ marginRight: "5px" }}></i>
                            Copy
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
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

export default AdminVMCredentials;
