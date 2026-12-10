import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "../../supabase";
import { formatCurrencyINR, formatDateTime } from "../../utils/virtualMemberUtils";

const AdminVMUsageLogs = () => {
  const [logs, setLogs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompanyId, setSelectedCompanyId] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [{ data: logData, error: logErr }, { data: compData, error: compErr }] = await Promise.all([
        supabase
          .from("vm_usage_logs")
          .select(
            `
            *,
            vm_members (id, member_name, phone, blood_group, member_code, user_id),
            vm_companies (id, company_name, offer_title, user_id)
          `
          )
          .order("used_at", { ascending: false }),
        supabase.from("vm_companies").select("id, company_name, offer_title").order("company_name", { ascending: true }),
      ]);

      if (logErr) throw logErr;
      if (compErr) throw compErr;
      setLogs(logData || []);
      setCompanies(compData || []);
    } catch (err) {
      console.error("Error fetching usage logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return logs.filter((log) => {
      if (selectedCompanyId !== "ALL" && log.company_id !== selectedCompanyId) {
        return false;
      }
      if (!q) return true;
      const memberName = (log.vm_members?.member_name || "").toLowerCase();
      const memberPhone = (log.vm_members?.phone || "").toLowerCase();
      const memberCode = (log.vm_members?.member_code || "").toLowerCase();
      const compName = (log.vm_companies?.company_name || "").toLowerCase();
      const desc = (log.description || "").toLowerCase();
      return (
        memberName.includes(q) ||
        memberPhone.includes(q) ||
        memberCode.includes(q) ||
        compName.includes(q) ||
        desc.includes(q)
      );
    });
  }, [logs, selectedCompanyId, searchTerm]);

  const totalAmount = useMemo(
    () => filteredLogs.reduce((sum, l) => sum + (Number(l.amount) || 0), 0),
    [filteredLogs]
  );

  const uniqueMembersCount = useMemo(
    () => new Set(filteredLogs.map((l) => l.member_id)).size,
    [filteredLogs]
  );

  // Company-wise breakdown across all logs
  const companyBreakdown = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[c.id] = {
        id: c.id,
        company_name: c.company_name,
        offer_title: c.offer_title,
        count: 0,
        totalAmount: 0,
      };
    });
    logs.forEach((l) => {
      const cid = l.company_id;
      if (!map[cid]) {
        map[cid] = {
          id: cid,
          company_name: l.vm_companies?.company_name || "Unknown Company",
          offer_title: l.vm_companies?.offer_title || "",
          count: 0,
          totalAmount: 0,
        };
      }
      map[cid].count += 1;
      map[cid].totalAmount += Number(l.amount) || 0;
    });
    return Object.values(map).sort((a, b) => b.totalAmount - a.totalAmount || b.count - a.count);
  }, [logs, companies]);

  const handleDeleteLog = async (id) => {
    if (!window.confirm("Delete this usage log entry?")) return;
    try {
      const { error } = await supabase.from("vm_usage_logs").delete().eq("id", id);
      if (error) throw error;
      fetchData();
    } catch (err) {
      alert("Error deleting log: " + err.message);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "26px" }}>
      {/* Summary KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "18px" }}>
        <div style={{ background: "#fff", padding: "22px", borderRadius: "16px", boxShadow: "0 6px 25px rgba(0,0,0,0.05)", borderLeft: "4px solid #ca1e14" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#777", textTransform: "uppercase" }}>Total Redemptions</div>
          <div style={{ fontSize: "30px", fontWeight: "900", color: "#222", marginTop: "6px" }}>{filteredLogs.length}</div>
        </div>

        <div style={{ background: "#fff", padding: "22px", borderRadius: "16px", boxShadow: "0 6px 25px rgba(0,0,0,0.05)", borderLeft: "4px solid #d4af37" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#777", textTransform: "uppercase" }}>Total Amount</div>
          <div style={{ fontSize: "28px", fontWeight: "900", color: "#166534", marginTop: "6px" }}>{formatCurrencyINR(totalAmount)}</div>
        </div>

        <div style={{ background: "#fff", padding: "22px", borderRadius: "16px", boxShadow: "0 6px 25px rgba(0,0,0,0.05)", borderLeft: "4px solid #2563eb" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#777", textTransform: "uppercase" }}>Unique Members Used</div>
          <div style={{ fontSize: "30px", fontWeight: "900", color: "#222", marginTop: "6px" }}>{uniqueMembersCount}</div>
        </div>

        <div style={{ background: "#fff", padding: "22px", borderRadius: "16px", boxShadow: "0 6px 25px rgba(0,0,0,0.05)", borderLeft: "4px solid #7c3aed" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#777", textTransform: "uppercase" }}>Partner Companies</div>
          <div style={{ fontSize: "30px", fontWeight: "900", color: "#222", marginTop: "6px" }}>{companies.length}</div>
        </div>
      </div>

      {/* Company-wise Usage Breakdown */}
      <div style={{ background: "#fff", padding: "26px", borderRadius: "20px", boxShadow: "0 10px 35px rgba(0,0,0,0.05)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
          <h5 style={{ margin: 0, fontWeight: "800", color: "#222" }}>Company-wise Usage Summary</h5>
          {selectedCompanyId !== "ALL" && (
            <button
              type="button"
              onClick={() => setSelectedCompanyId("ALL")}
              style={{
                background: "#fef2f2",
                color: "#ca1e14",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                padding: "6px 14px",
                fontWeight: "700",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Clear Company Filter
            </button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: "14px" }}>
          {companyBreakdown.map((c) => {
            const isSelected = selectedCompanyId === c.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedCompanyId(isSelected ? "ALL" : c.id)}
                style={{
                  padding: "16px",
                  borderRadius: "14px",
                  border: isSelected ? "2px solid #ca1e14" : "1px solid #eee",
                  backgroundColor: isSelected ? "#fff5f5" : "#fafafa",
                  cursor: "pointer",
                  transition: "0.2s",
                }}
              >
                <div style={{ fontWeight: "800", color: "#222", fontSize: "14px" }}>{c.company_name}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: "10px" }}>
                  <span style={{ fontSize: "12px", color: "#666", fontWeight: "600" }}>{c.count} uses</span>
                  <span style={{ fontSize: "16px", fontWeight: "900", color: "#166534" }}>{formatCurrencyINR(c.totalAmount)}</span>
                </div>
              </div>
            );
          })}
          {companyBreakdown.length === 0 && (
            <div style={{ color: "#888", fontSize: "14px" }}>No companies available yet.</div>
          )}
        </div>
      </div>

      {/* Detailed Logs Table with Filter */}
      <div style={{ background: "#fff", padding: "30px", borderRadius: "20px", boxShadow: "0 10px 35px rgba(0,0,0,0.05)" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "14px",
            marginBottom: "22px",
          }}
        >
          <h4 style={{ margin: 0, fontWeight: "800", color: "#222" }}>
            Member Usage Logs ({filteredLogs.length})
          </h4>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              style={{
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid #ddd",
                fontSize: "14px",
                fontWeight: "600",
                backgroundColor: "#fafafa",
                minWidth: "200px",
              }}
            >
              <option value="ALL">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Search member, offer description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid #ddd",
                fontSize: "14px",
                backgroundColor: "#fafafa",
                minWidth: "220px",
              }}
            />

            <button
              type="button"
              onClick={fetchData}
              style={{
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid #ddd",
                background: "#fff",
                cursor: "pointer",
                fontWeight: "700",
                color: "#333",
              }}
              title="Refresh"
            >
              <i className="fas fa-sync-alt"></i>
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "760px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Date & Time</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Member</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Company</th>
                <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Offer Given (Description)</th>
                <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Amount</th>
                <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#888" }}>Loading logs...</td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: "35px", textAlign: "center", color: "#888" }}>
                    No usage logs found for the selected filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                    <td style={{ padding: "14px", fontSize: "13px", color: "#555", whiteSpace: "nowrap" }}>
                      {formatDateTime(log.used_at)}
                    </td>
                    <td style={{ padding: "14px" }}>
                      <div style={{ fontWeight: "700", color: "#222" }}>{log.vm_members?.member_name || "Unknown"}</div>
                      <div style={{ fontSize: "12px", color: "#777" }}>
                        {log.vm_members?.phone} • <code>{log.vm_members?.member_code}</code>
                      </div>
                    </td>
                    <td style={{ padding: "14px", fontWeight: "700", color: "#ca1e14" }}>
                      {log.vm_companies?.company_name || "Unknown"}
                    </td>
                    <td style={{ padding: "14px", fontSize: "14px", color: "#333", maxWidth: "280px" }}>
                      {log.description}
                    </td>
                    <td style={{ padding: "14px", textAlign: "right", fontWeight: "900", color: "#166534", fontSize: "15px", whiteSpace: "nowrap" }}>
                      {formatCurrencyINR(log.amount)}
                    </td>
                    <td style={{ padding: "14px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        title="Delete log"
                        style={{ background: "none", border: "none", color: "#ca1e14", cursor: "pointer", fontSize: "15px" }}
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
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

export default AdminVMUsageLogs;
