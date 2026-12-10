import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Html5QrcodeScanner } from "html5-qrcode";
import { supabase } from "../supabase";
import jyfLogo from "../assets/img/jyf_logo.png";
import PremiumMemberCard from "../component/VirtualMember/PremiumMemberCard";
import { formatCurrencyINR, formatDateTime } from "../utils/virtualMemberUtils";

const STORAGE_KEY = "jyf_vm_company_session";

const CompanyPartnerPortal = () => {
  const [company, setCompany] = useState(null);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState("scanner"); // "scanner" | "logs"
  const [scannerKey, setScannerKey] = useState(0);
  const [manualCode, setManualCode] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [scannedMember, setScannedMember] = useState(null);
  const [scanError, setScanError] = useState("");

  // Usage form state
  const [offerDesc, setOfferDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [submittingUsage, setSubmittingUsage] = useState(false);
  const [usageSuccess, setUsageSuccess] = useState("");

  // Company usage logs
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const loadCompanyLogs = useCallback(async (companyId) => {
    setLoadingLogs(true);
    try {
      const [{ data: freshCompany }, { data: logData }] = await Promise.all([
        supabase.from("vm_companies").select("*").eq("id", companyId).single(),
        supabase
          .from("vm_usage_logs")
          .select("*, vm_members(member_name, phone, blood_group, member_code)")
          .eq("company_id", companyId)
          .order("used_at", { ascending: false }),
      ]);
      if (freshCompany) {
        setCompany(freshCompany);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(freshCompany));
      }
      setLogs(logData || []);
    } catch (err) {
      console.error("Error loading company logs:", err);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.id) {
          setCompany(parsed);
          loadCompanyLogs(parsed.id);
        }
      } catch (e) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, [loadCompanyLogs]);

  const lookupMemberByCode = useCallback(async (rawCode) => {
    const code = (rawCode || "").trim();
    if (!code) return;
    setLookingUp(true);
    setScanError("");
    setUsageSuccess("");
    try {
      const { data, error } = await supabase
        .from("vm_members")
        .select("*")
        .or(`member_code.eq.${code},user_id.eq.${code}`)
        .single();

      if (error || !data) {
        setScanError(`No Virtual Member found for code "${code}".`);
        setScannedMember(null);
      } else {
        setScannedMember(data);
        setOfferDesc("");
        setAmount("");
      }
    } catch (err) {
      setScanError("Failed to look up member. Please try again.");
      setScannedMember(null);
    } finally {
      setLookingUp(false);
    }
  }, []);

  // Initialize QR Scanner when on scanner tab and no member currently open
  useEffect(() => {
    if (!company || activeTab !== "scanner" || scannedMember) return;

    let scanner = null;
    const timer = setTimeout(() => {
      const readerEl = document.getElementById("company-qr-reader");
      if (!readerEl) return;

      scanner = new Html5QrcodeScanner("company-qr-reader", {
        fps: 10,
        qrbox: { width: 240, height: 240 },
      });

      scanner.render(
        (decodedText) => {
          try {
            scanner.clear();
          } catch (e) {}
          lookupMemberByCode(decodedText);
        },
        () => {
          // ignore scan noise
        }
      );
    }, 150);

    return () => {
      clearTimeout(timer);
      if (scanner) {
        try {
          scanner.clear();
        } catch (e) {}
      }
    };
  }, [company, activeTab, scannedMember, scannerKey, lookupMemberByCode]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    if (!userId.trim() || !password.trim()) {
      setLoginError("Please enter Company User ID and Password.");
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase
        .from("vm_companies")
        .select("*")
        .eq("user_id", userId.trim())
        .eq("password", password.trim())
        .single();

      if (error || !data) {
        setLoginError("Invalid Company ID or Password. Please contact JYF Admin.");
        return;
      }

      setCompany(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      loadCompanyLogs(data.id);
    } catch (err) {
      setLoginError("Login failed. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCompany(null);
    setScannedMember(null);
    setUserId("");
    setPassword("");
    setLogs([]);
  };

  const handleRecordUsage = async (e) => {
    e.preventDefault();
    if (!scannedMember || !company) return;
    if (!scannedMember.is_active) {
      alert("This member's card is currently INACTIVE.");
      return;
    }
    if (!offerDesc.trim()) {
      alert("Please enter the offer description (kya offer diya?).");
      return;
    }

    setSubmittingUsage(true);
    try {
      const { error } = await supabase.from("vm_usage_logs").insert([
        {
          member_id: scannedMember.id,
          company_id: company.id,
          description: offerDesc.trim(),
          amount: Number(amount) || 0,
        },
      ]);

      if (error) throw error;

      setUsageSuccess(
        `Offer recorded for ${scannedMember.member_name} (${formatCurrencyINR(Number(amount) || 0)})!`
      );
      setOfferDesc("");
      setAmount("");
      loadCompanyLogs(company.id);
    } catch (err) {
      console.error("Failed to record usage:", err);
      alert("Failed to record offer usage: " + err.message);
    } finally {
      setSubmittingUsage(false);
    }
  };

  const handleScanNext = () => {
    setScannedMember(null);
    setScanError("");
    setUsageSuccess("");
    setManualCode("");
    setScannerKey((prev) => prev + 1);
  };

  const totalAmount = logs.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

  // LOGIN SCREEN
  if (!company) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #0b0d12 0%, #1b1710 55%, #0e131d 100%)",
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
              Partner Company Login
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "#666" }}>
              Scan Virtual Member QR Cards & Record Offers Given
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
                Company User ID
              </label>
              <input
                type="text"
                placeholder="e.g., JYFC-1234AB"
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
                background: "linear-gradient(135deg, #d4af37 0%, #b58d1e 100%)",
                color: "#111",
                fontWeight: "900",
                fontSize: "15px",
                cursor: "pointer",
                boxShadow: "0 10px 25px rgba(212, 175, 55, 0.35)",
              }}
            >
              {loggingIn ? "Logging in..." : "Login to Company Portal"}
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
            <Link to="/virtual-member" style={{ color: "#ca1e14", textDecoration: "none", fontWeight: "700" }}>
              Member Portal <i className="fas fa-arrow-right" style={{ marginLeft: "4px" }}></i>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // LOGGED-IN COMPANY PORTAL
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
                JYF Partner Company
              </div>
              <div style={{ fontSize: "18px", fontWeight: "800" }}>{company.company_name}</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <span
              style={{
                background: "rgba(212,175,55,0.18)",
                border: "1px solid rgba(212,175,55,0.5)",
                color: "#f5dc8f",
                padding: "6px 14px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: "700",
              }}
            >
              Offer: {company.offer_title}
            </span>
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
        {/* Tabs */}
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
          <button
            type="button"
            onClick={() => setActiveTab("scanner")}
            style={{
              flex: "1 1 200px",
              padding: "12px 18px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              fontWeight: "800",
              fontSize: "14px",
              background: activeTab === "scanner" ? "linear-gradient(135deg, #ca1e14, #a0140c)" : "transparent",
              color: activeTab === "scanner" ? "#fff" : "#444",
            }}
          >
            <i className="fas fa-qrcode" style={{ marginRight: "8px" }}></i>
            Scan Member Card
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("logs")}
            style={{
              flex: "1 1 200px",
              padding: "12px 18px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              fontWeight: "800",
              fontSize: "14px",
              background: activeTab === "logs" ? "linear-gradient(135deg, #ca1e14, #a0140c)" : "transparent",
              color: activeTab === "logs" ? "#fff" : "#444",
            }}
          >
            <i className="fas fa-list-alt" style={{ marginRight: "8px" }}></i>
            Company Usage Logs ({logs.length})
          </button>
        </div>

        {/* TAB 1: QR SCANNER & RECORD OFFER */}
        {activeTab === "scanner" && (
          <div style={{ background: "#fff", borderRadius: "24px", padding: "32px 24px", boxShadow: "0 10px 35px rgba(0,0,0,0.05)" }}>
            {!scannedMember ? (
              <div style={{ maxWidth: "560px", margin: "0 auto", textAlign: "center" }}>
                <h3 style={{ margin: "0 0 8px", fontWeight: "900", color: "#222" }}>Scan Virtual Member QR</h3>
                <p style={{ margin: "0 0 22px", fontSize: "14px", color: "#666" }}>
                  Point the camera at the member&apos;s Virtual Card QR code to verify their profile and record the offer given.
                </p>

                {scanError && (
                  <div
                    style={{
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      color: "#991b1b",
                      padding: "12px 16px",
                      borderRadius: "12px",
                      fontSize: "14px",
                      fontWeight: "700",
                      marginBottom: "18px",
                    }}
                  >
                    {scanError}
                  </div>
                )}

                <div
                  id="company-qr-reader"
                  key={scannerKey}
                  style={{ borderRadius: "16px", overflow: "hidden", border: "1px solid #ddd" }}
                ></div>

                {/* Manual Code Lookup Fallback */}
                <div style={{ marginTop: "28px", paddingTop: "22px", borderTop: "1px solid #eee" }}>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#555", marginBottom: "10px" }}>
                    Or Enter Card ID / Member User ID Manually
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      lookupMemberByCode(manualCode);
                    }}
                    style={{ display: "flex", gap: "10px" }}
                  >
                    <input
                      type="text"
                      placeholder="e.g., JYF-VM-1234-ABCD or JYFM-1234AB"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      style={{
                        flex: 1,
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: "1px solid #ddd",
                        fontSize: "14px",
                      }}
                    />
                    <button
                      type="submit"
                      disabled={lookingUp}
                      style={{
                        background: "#1c1f26",
                        color: "#f5dc8f",
                        border: "1px solid #d4af37",
                        borderRadius: "10px",
                        padding: "0 22px",
                        fontWeight: "800",
                        cursor: "pointer",
                      }}
                    >
                      {lookingUp ? "..." : "Verify"}
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              /* SCANNED MEMBER CARD + OFFER RECORD FORM */
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "32px", alignItems: "start" }}>
                {/* Left: Verified Member's Premium Card */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                    <h4 style={{ margin: 0, fontWeight: "800", color: "#222" }}>
                      <i className="fas fa-check-circle" style={{ color: scannedMember.is_active ? "#16a34a" : "#dc2626", marginRight: "8px" }}></i>
                      Member Verified
                    </h4>
                    <button
                      type="button"
                      onClick={handleScanNext}
                      style={{
                        background: "#f3f4f6",
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                        padding: "7px 14px",
                        fontWeight: "700",
                        fontSize: "13px",
                        cursor: "pointer",
                      }}
                    >
                      <i className="fas fa-qrcode" style={{ marginRight: "6px" }}></i> Scan Another
                    </button>
                  </div>
                  <PremiumMemberCard member={scannedMember} showActions={false} compact={true} />
                </div>

                {/* Right: Record Offer Given Form */}
                <div
                  style={{
                    background: "#fafafa",
                    border: "1px solid #eee",
                    borderRadius: "18px",
                    padding: "26px",
                  }}
                >
                  <h4 style={{ margin: "0 0 6px", fontWeight: "800", color: "#222" }}>
                    Record Offer Usage
                  </h4>
                  <p style={{ margin: "0 0 20px", fontSize: "13px", color: "#666" }}>
                    Enter what offer was given to <strong>{scannedMember.member_name}</strong> and the amount.
                  </p>

                  {!scannedMember.is_active && (
                    <div
                      style={{
                        background: "#fef2f2",
                        border: "1px solid #fecaca",
                        color: "#991b1b",
                        padding: "12px",
                        borderRadius: "10px",
                        fontWeight: "700",
                        fontSize: "13px",
                        marginBottom: "16px",
                      }}
                    >
                      Warning: This member card is INACTIVE and cannot redeem offers.
                    </div>
                  )}

                  {usageSuccess && (
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        color: "#166534",
                        padding: "14px",
                        borderRadius: "12px",
                        fontWeight: "700",
                        fontSize: "14px",
                        marginBottom: "18px",
                      }}
                    >
                      <i className="fas fa-check-circle" style={{ marginRight: "8px" }}></i>
                      {usageSuccess}
                    </div>
                  )}

                  <form onSubmit={handleRecordUsage}>
                    <div style={{ marginBottom: "16px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                        <label style={{ fontWeight: "700", fontSize: "13px", color: "#333", margin: 0 }}>
                          Offer Description (Kya offer diya?) *
                        </label>
                        {company.offer_title && (
                          <button
                            type="button"
                            onClick={() => setOfferDesc(company.offer_title)}
                            style={{
                              background: "none",
                              border: "none",
                              color: "#ca1e14",
                              fontSize: "12px",
                              fontWeight: "700",
                              cursor: "pointer",
                              textDecoration: "underline",
                            }}
                          >
                            Use Default Offer
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={3}
                        placeholder="e.g., 20% discount on blood test package / Free consultation"
                        value={offerDesc}
                        onChange={(e) => setOfferDesc(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "12px 14px",
                          borderRadius: "10px",
                          border: "1px solid #ddd",
                          fontSize: "14px",
                          background: "#fff",
                          resize: "vertical",
                        }}
                        required
                        disabled={!scannedMember.is_active}
                      />
                    </div>

                    <div style={{ marginBottom: "22px" }}>
                      <label style={{ display: "block", fontWeight: "700", fontSize: "13px", color: "#333", marginBottom: "6px" }}>
                        Amount (₹) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="e.g., 500"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "12px 14px",
                          borderRadius: "10px",
                          border: "1px solid #ddd",
                          fontSize: "15px",
                          background: "#fff",
                        }}
                        required
                        disabled={!scannedMember.is_active}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingUsage || !scannedMember.is_active}
                      style={{
                        width: "100%",
                        padding: "13px",
                        borderRadius: "12px",
                        border: "none",
                        background: scannedMember.is_active
                          ? "linear-gradient(135deg, #16a34a 0%, #15803d 100%)"
                          : "#ccc",
                        color: "#fff",
                        fontWeight: "800",
                        fontSize: "15px",
                        cursor: scannedMember.is_active ? "pointer" : "not-allowed",
                      }}
                    >
                      {submittingUsage ? "Saving..." : "Submit & Record Usage"}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COMPANY USAGE LOGS */}
        {activeTab === "logs" && (
          <div style={{ background: "#fff", borderRadius: "24px", padding: "30px", boxShadow: "0 10px 35px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px", marginBottom: "24px" }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: "900", color: "#222" }}>Usage Logs at {company.company_name}</h3>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#666" }}>
                  All Virtual Member redemptions recorded by your company.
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
                <div style={{ fontSize: "11px", color: "#166534", fontWeight: "700", textTransform: "uppercase" }}>
                  Total Amount ({logs.length} uses)
                </div>
                <div style={{ fontSize: "20px", fontWeight: "900", color: "#166534" }}>{formatCurrencyINR(totalAmount)}</div>
              </div>
            </div>

            {loadingLogs ? (
              <div style={{ padding: "40px", textAlign: "center", color: "#888" }}>Loading logs...</div>
            ) : logs.length === 0 ? (
              <div style={{ padding: "45px 20px", textAlign: "center", color: "#888" }}>
                No member redemptions recorded yet. Scan a member&apos;s QR code to log your first redemption.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "650px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8f9fa", borderBottom: "2px solid #eee" }}>
                      <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Date & Time</th>
                      <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Member</th>
                      <th style={{ padding: "14px", textAlign: "left", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Offer Given</th>
                      <th style={{ padding: "14px", textAlign: "right", fontSize: "12px", color: "#666", textTransform: "uppercase" }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((l) => (
                      <tr key={l.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                        <td style={{ padding: "14px", fontSize: "13px", color: "#555", whiteSpace: "nowrap" }}>
                          {formatDateTime(l.used_at)}
                        </td>
                        <td style={{ padding: "14px" }}>
                          <div style={{ fontWeight: "700", color: "#222" }}>{l.vm_members?.member_name || "Member"}</div>
                          <div style={{ fontSize: "12px", color: "#777" }}>
                            {l.vm_members?.phone} • {l.vm_members?.blood_group}
                          </div>
                        </td>
                        <td style={{ padding: "14px", fontSize: "14px", color: "#333" }}>{l.description}</td>
                        <td style={{ padding: "14px", textAlign: "right", fontWeight: "900", color: "#166534", fontSize: "15px" }}>
                          {formatCurrencyINR(l.amount)}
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

export default CompanyPartnerPortal;
