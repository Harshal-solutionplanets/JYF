import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase";
import jyfLogo from "../assets/img/jyf_logo.png";
import PremiumMemberCard from "../component/VirtualMember/PremiumMemberCard";
import { formatCurrencyINR, formatDateTime } from "../utils/virtualMemberUtils";

const STORAGE_KEY = "jyf_vm_member_session";

const VirtualMemberPortal = () => {
  const [member, setMember] = useState(null);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState("card"); // "card" | "schemes" | "usage"
  const [schemes, setSchemes] = useState([]);
  const [usageLogs, setUsageLogs] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [schemeSearch, setSchemeSearch] = useState("");

  const loadMemberData = useCallback(async (memberId) => {
    setLoadingData(true);
    try {
      const [{ data: freshMember }, { data: schemeData }, { data: usageData }] = await Promise.all([
        supabase.from("vm_members").select("*").eq("id", memberId).single(),
        supabase
          .from("vm_companies")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("vm_usage_logs")
          .select("*, vm_companies(company_name, offer_title, category)")
          .eq("member_id", memberId)
          .order("used_at", { ascending: false }),
      ]);

      if (freshMember) {
        setMember(freshMember);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(freshMember));
      }
      setSchemes(schemeData || []);
      setUsageLogs(usageData || []);
    } catch (err) {
      console.error("Error loading member portal data:", err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.id) {
          setMember(parsed);
          loadMemberData(parsed.id);
        }
      } catch (e) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, [loadMemberData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    if (!userId.trim() || !password.trim()) {
      setLoginError("Please enter both User ID and Password.");
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase
        .from("vm_members")
        .select("*")
        .eq("user_id", userId.trim())
        .eq("password", password.trim())
        .single();

      if (error || !data) {
        setLoginError("Invalid User ID or Password. Please check with JYF Admin.");
        return;
      }

      setMember(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      loadMemberData(data.id);
    } catch (err) {
      setLoginError("Login failed. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMember(null);
    setUserId("");
    setPassword("");
    setSchemes([]);
    setUsageLogs([]);
  };

  const totalUsedAmount = usageLogs.reduce((sum, u) => sum + (Number(u.amount) || 0), 0);

  const filteredSchemes = schemes.filter((s) => {
    const q = schemeSearch.toLowerCase();
    return (
      (s.company_name || "").toLowerCase().includes(q) ||
      (s.offer_title || "").toLowerCase().includes(q) ||
      (s.offer_description || "").toLowerCase().includes(q) ||
      (s.category || "").toLowerCase().includes(q)
    );
  });

  // LOGIN SCREEN
  if (!member) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #0b0d12 0%, #1d1610 55%, #12151e 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "430px",
            background: "#ffffff",
            borderRadius: "24px",
            padding: "38px 32px",
            boxShadow: "0 25px 65px rgba(0,0,0,0.45)",
            border: "2px solid #d4af37",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <img src={jyfLogo} alt="JYF Logo" style={{ height: "72px", marginBottom: "12px" }} />
            <div style={{ fontSize: "11px", fontWeight: "800", letterSpacing: "2px", color: "#b58d1e", textTransform: "uppercase" }}>
              Jain Youth Foundation
            </div>
            <h2 style={{ margin: "6px 0 6px", fontWeight: "900", color: "#111", fontSize: "24px" }}>
              Virtual Member Login
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
              Access your Premium Card, Active Schemes & Usage History
            </p>
          </div>

          {loginError && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                padding: "12px 14px",
                borderRadius: "10px",
                fontSize: "13px",
                fontWeight: "600",
                marginBottom: "18px",
              }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontWeight: "700", fontSize: "13px", color: "#333", marginBottom: "6px" }}>
                Member User ID
              </label>
              <input
                type="text"
                placeholder="e.g., JYFM-1234AB"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 15px",
                  borderRadius: "10px",
                  border: "1px solid #ddd",
                  fontSize: "15px",
                  background: "#fafafa",
                }}
                required
              />
            </div>

            <div style={{ marginBottom: "22px" }}>
              <label style={{ display: "block", fontWeight: "700", fontSize: "13px", color: "#333", marginBottom: "6px" }}>
                Password
              </label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 15px",
                  borderRadius: "10px",
                  border: "1px solid #ddd",
                  fontSize: "15px",
                  background: "#fafafa",
                }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              style={{
                width: "100%",
                padding: "13px",
                borderRadius: "12px",
                border: "none",
                background: "linear-gradient(135deg, #ca1e14 0%, #9b120a 100%)",
                color: "#fff",
                fontWeight: "800",
                fontSize: "15px",
                cursor: "pointer",
                boxShadow: "0 10px 25px rgba(202, 30, 20, 0.3)",
              }}
            >
              {loggingIn ? "Logging in..." : "Login to Member Portal"}
            </button>
          </form>

          <div
            style={{
              marginTop: "24px",
              paddingTop: "18px",
              borderTop: "1px solid #eee",
              display: "flex",
              justifyContent: "space-between",
              fontSize: "13px",
            }}
          >
            <Link to="/" style={{ color: "#666", textDecoration: "none", fontWeight: "600" }}>
              <i className="fas fa-arrow-left" style={{ marginRight: "5px" }}></i> Back to Website
            </Link>
            <Link to="/company-portal" style={{ color: "#ca1e14", textDecoration: "none", fontWeight: "700" }}>
              Company Portal <i className="fas fa-arrow-right" style={{ marginLeft: "4px" }}></i>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // LOGGED-IN MEMBER DASHBOARD
  return (
    <div style={{ minHeight: "100vh", background: "#f4f6f9", paddingBottom: "60px" }}>
      {/* Top Navbar */}
      <div
        style={{
          background: "linear-gradient(135deg, #0b0d12 0%, #1f1910 100%)",
          borderBottom: "2px solid #d4af37",
          padding: "16px 24px",
          color: "#fff",
        }}
      >
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ background: "#fff", borderRadius: "10px", padding: "4px", width: "44px", height: "44px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <img src={jyfLogo} alt="JYF" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "#f3d98b", fontWeight: "700", letterSpacing: "1.4px", textTransform: "uppercase" }}>
                JYF Virtual Member
              </div>
              <div style={{ fontSize: "17px", fontWeight: "800" }}>Welcome, {member.member_name}</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              onClick={() => loadMemberData(member.id)}
              style={{
                background: "rgba(255,255,255,0.1)",
                color: "#f3d98b",
                border: "1px solid rgba(212,175,55,0.4)",
                borderRadius: "8px",
                padding: "8px 14px",
                fontWeight: "700",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <i className="fas fa-sync-alt" style={{ marginRight: "6px" }}></i> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                background: "#ca1e14",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontWeight: "700",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <i className="fas fa-sign-out-alt" style={{ marginRight: "6px" }}></i> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: "1100px", margin: "28px auto 0", padding: "0 20px" }}>
        {/* Navigation Tabs */}
        <div
          style={{
            display: "flex",
            gap: "12px",
            marginBottom: "28px",
            flexWrap: "wrap",
            background: "#fff",
            padding: "10px",
            borderRadius: "16px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
          }}
        >
          {[
            { key: "card", label: "My Premium Card", icon: "fas fa-id-card" },
            { key: "schemes", label: `Active Schemes (${schemes.length})`, icon: "fas fa-tags" },
            { key: "usage", label: `Your Usage (${usageLogs.length})`, icon: "fas fa-history" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                flex: "1 1 180px",
                padding: "12px 18px",
                borderRadius: "12px",
                border: "none",
                cursor: "pointer",
                fontWeight: "800",
                fontSize: "14px",
                background: activeTab === tab.key ? "linear-gradient(135deg, #ca1e14, #a0140c)" : "transparent",
                color: activeTab === tab.key ? "#fff" : "#444",
                transition: "0.2s",
              }}
            >
              <i className={tab.icon} style={{ marginRight: "8px" }}></i>
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: PREMIUM CARD */}
        {activeTab === "card" && (
          <div
            style={{
              background: "#fff",
              borderRadius: "24px",
              padding: "36px 24px",
              boxShadow: "0 10px 35px rgba(0,0,0,0.05)",
              textAlign: "center",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontWeight: "900", color: "#222" }}>Your JYF Privilege Card</h3>
            <p style={{ margin: "0 0 28px", color: "#666", fontSize: "14px" }}>
              Show this QR code at any JYF Partner Company to avail exclusive member benefits.
            </p>
            <PremiumMemberCard member={member} showActions={true} />
          </div>
        )}

        {/* TAB 2: ACTIVE SCHEMES */}
        {activeTab === "schemes" && (
          <div style={{ background: "#fff", borderRadius: "24px", padding: "30px", boxShadow: "0 10px 35px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px", marginBottom: "24px" }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: "900", color: "#222" }}>Active Schemes & Partner Offers</h3>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                  Present your Virtual Member QR Card at these partner companies to redeem offers.
                </p>
              </div>
              <input
                type="text"
                placeholder="Search company or offer..."
                value={schemeSearch}
                onChange={(e) => setSchemeSearch(e.target.value)}
                style={{
                  padding: "10px 15px",
                  borderRadius: "10px",
                  border: "1px solid #ddd",
                  fontSize: "14px",
                  minWidth: "240px",
                  background: "#fafafa",
                }}
              />
            </div>

            {loadingData ? (
              <div style={{ padding: "40px", textAlign: "center", color: "#888" }}>Loading active schemes...</div>
            ) : filteredSchemes.length === 0 ? (
              <div style={{ padding: "40px", textAlign: "center", color: "#888" }}>
                No active schemes available right now.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
                {filteredSchemes.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      borderRadius: "18px",
                      border: "1px solid #eee",
                      padding: "22px",
                      background: "linear-gradient(180deg, #ffffff 0%, #fcfbf7 100%)",
                      boxShadow: "0 6px 20px rgba(0,0,0,0.04)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: "800",
                            padding: "4px 10px",
                            borderRadius: "999px",
                            background: "#fef3c7",
                            color: "#92400e",
                            textTransform: "uppercase",
                          }}
                        >
                          {s.category || "Partner Offer"}
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: "800",
                            color: "#166534",
                          }}
                        >
                          ● ACTIVE
                        </span>
                      </div>

                      <h4 style={{ margin: "0 0 8px", fontWeight: "800", color: "#111", fontSize: "18px" }}>
                        {s.company_name}
                      </h4>

                      <div
                        style={{
                          background: "linear-gradient(135deg, #fff5f5 0%, #fee2e2 100%)",
                          border: "1px solid #fecaca",
                          borderRadius: "12px",
                          padding: "12px 14px",
                          color: "#ca1e14",
                          fontWeight: "800",
                          fontSize: "15px",
                          marginBottom: "12px",
                        }}
                      >
                        <i className="fas fa-gift" style={{ marginRight: "8px" }}></i>
                        {s.offer_title}
                      </div>

                      {s.offer_description && (
                        <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#555", lineHeight: "1.5" }}>
                          {s.offer_description}
                        </p>
                      )}
                    </div>

                    <div style={{ borderTop: "1px solid #eee", paddingTop: "12px", fontSize: "12px", color: "#666", display: "flex", flexDirection: "column", gap: "4px" }}>
                      {s.address && (
                        <div>
                          <i className="fas fa-map-marker-alt" style={{ color: "#ca1e14", marginRight: "6px" }}></i>
                          {s.address}
                        </div>
                      )}
                      {s.contact_phone && (
                        <div>
                          <i className="fas fa-phone-alt" style={{ color: "#ca1e14", marginRight: "6px" }}></i>
                          {s.contact_phone}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: YOUR USAGE */}
        {activeTab === "usage" && (
          <div style={{ background: "#fff", borderRadius: "24px", padding: "30px", boxShadow: "0 10px 35px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px", marginBottom: "24px" }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: "900", color: "#222" }}>Your Offer Usage History</h3>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                  Track every offer redeemed using your JYF Virtual Member Card.
                </p>
              </div>
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  borderRadius: "12px",
                  padding: "10px 18px",
                  textAlign: "right",
                }}
              >
                <div style={{ fontSize: "11px", color: "#166534", fontWeight: "700", textTransform: "uppercase" }}>Total Usage Amount</div>
                <div style={{ fontSize: "20px", fontWeight: "900", color: "#166534" }}>{formatCurrencyINR(totalUsedAmount)}</div>
              </div>
            </div>

            {loadingData ? (
              <div style={{ padding: "40px", textAlign: "center", color: "#888" }}>Loading your usage history...</div>
            ) : usageLogs.length === 0 ? (
              <div style={{ padding: "45px 20px", textAlign: "center", color: "#888" }}>
                <i className="fas fa-receipt" style={{ fontSize: "38px", color: "#ddd", marginBottom: "12px", display: "block" }}></i>
                You haven&apos;t used any partner offers yet. Check the Active Schemes tab to explore benefits!
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "620px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                      <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Date & Time</th>
                      <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Company</th>
                      <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Offer Given</th>
                      <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usageLogs.map((u) => (
                      <tr key={u.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                        <td style={{ padding: "14px", fontSize: "13px", color: "#555", whiteSpace: "nowrap" }}>
                          {formatDateTime(u.used_at)}
                        </td>
                        <td style={{ padding: "14px", fontWeight: "800", color: "#222" }}>
                          {u.vm_companies?.company_name || "Partner Company"}
                        </td>
                        <td style={{ padding: "14px", fontSize: "14px", color: "#333" }}>
                          {u.description}
                        </td>
                        <td style={{ padding: "14px", textAlign: "right", fontWeight: "900", color: "#166534", fontSize: "15px" }}>
                          {formatCurrencyINR(u.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default VirtualMemberPortal;
