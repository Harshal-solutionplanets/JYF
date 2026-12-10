import React, { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import html2canvas from "html2canvas";
import jyfLogo from "../../assets/img/jyf_logo.png";

const PremiumMemberCard = ({ member, showActions = true, compact = false }) => {
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  if (!member) return null;

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
      });
      const link = document.createElement("a");
      const safeName = (member.member_name || "JYF-Member").replace(/[^a-zA-Z0-9_-]/g, "_");
      link.download = `JYF_Virtual_Card_${safeName}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Failed to download card:", err);
      alert("Could not download card image. Please try Print instead.");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const printWindow = window.open("", "_blank", "width=700,height=500");
      if (!printWindow) {
        alert("Please allow pop-ups to print the card.");
        return;
      }
      printWindow.document.write(`
        <html>
          <head>
            <title>JYF Virtual Member Card - ${member.member_name}</title>
            <style>
              body { display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #fff; }
              img { max-width: 520px; width: 100%; height: auto; border-radius: 20px; }
              @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
            </style>
          </head>
          <body>
            <img src="${dataUrl}" onload="window.print(); window.close();" />
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (err) {
      console.error("Print failed:", err);
    }
  };

  const isActive = member.is_active !== false;

  return (
    <div style={{ width: "100%", maxWidth: compact ? "460px" : "520px", margin: "0 auto" }}>
      {/* Premium Card Container */}
      <div
        ref={cardRef}
        style={{
          position: "relative",
          borderRadius: "22px",
          padding: compact ? "22px" : "28px",
          background: "linear-gradient(135deg, #0b0d12 0%, #1c1710 48%, #0e1017 100%)",
          border: "2px solid #d4af37",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 232, 163, 0.35)",
          color: "#ffffff",
          overflow: "hidden",
          fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Ambient Gold Glow Accents */}
        <div
          style={{
            position: "absolute",
            top: "-60px",
            right: "-60px",
            width: "210px",
            height: "210px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(212,175,55,0.22) 0%, rgba(212,175,55,0) 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-70px",
            left: "-50px",
            width: "220px",
            height: "220px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(202,30,20,0.18) 0%, rgba(202,30,20,0) 70%)",
            pointerEvents: "none",
          }}
        />
        {/* Subtle Inner Gold Border */}
        <div
          style={{
            position: "absolute",
            inset: "8px",
            borderRadius: "16px",
            border: "1px solid rgba(212, 175, 55, 0.25)",
            pointerEvents: "none",
          }}
        />

        {/* Header: Logo + Organization Title + Status */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            paddingBottom: "16px",
            borderBottom: "1px solid rgba(212, 175, 55, 0.28)",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: compact ? "50px" : "58px",
                height: compact ? "50px" : "58px",
                borderRadius: "14px",
                background: "rgba(255, 255, 255, 0.96)",
                padding: "5px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1.5px solid #d4af37",
                boxShadow: "0 4px 14px rgba(212, 175, 55, 0.28)",
                flexShrink: 0,
              }}
            >
              <img
                src={jyfLogo}
                alt="JYF Logo"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: compact ? "10px" : "11px",
                  fontWeight: "700",
                  letterSpacing: "2px",
                  color: "#f3d98b",
                  textTransform: "uppercase",
                }}
              >
                Jain Youth Foundation
              </div>
              <div
                style={{
                  fontSize: compact ? "14px" : "16px",
                  fontWeight: "800",
                  letterSpacing: "0.8px",
                  color: "#ffffff",
                  marginTop: "2px",
                }}
              >
                PRIVILEGE MEMBER CARD
              </div>
            </div>
          </div>

          <span
            style={{
              padding: "5px 12px",
              borderRadius: "999px",
              fontSize: "10px",
              fontWeight: "800",
              letterSpacing: "1.2px",
              textTransform: "uppercase",
              background: isActive
                ? "linear-gradient(135deg, rgba(40,167,69,0.28), rgba(40,167,69,0.12))"
                : "linear-gradient(135deg, rgba(220,53,69,0.3), rgba(220,53,69,0.12))",
              color: isActive ? "#6ff796" : "#ff8a95",
              border: isActive ? "1px solid rgba(111,247,150,0.45)" : "1px solid rgba(255,138,149,0.45)",
              flexShrink: 0,
            }}
          >
            {isActive ? "ACTIVE" : "INACTIVE"}
          </span>
        </div>

        {/* Body: Member Details + QR Code */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
            marginTop: "18px",
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* Left Details */}
          <div style={{ flex: "1 1 220px", minWidth: "190px" }}>
            <div
              style={{
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "1.6px",
                color: "#bfa560",
                fontWeight: "600",
              }}
            >
              Member Name
            </div>
            <div
              style={{
                fontSize: compact ? "20px" : "24px",
                fontWeight: "800",
                color: "#ffffff",
                letterSpacing: "0.3px",
                lineHeight: "1.2",
                marginTop: "4px",
                marginBottom: "16px",
                wordBreak: "break-word",
              }}
            >
              {member.member_name}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
              {/* Blood Group */}
              <div
                style={{
                  background: "rgba(202, 30, 20, 0.2)",
                  border: "1px solid rgba(255, 107, 107, 0.45)",
                  borderRadius: "12px",
                  padding: "8px 14px",
                  minWidth: "96px",
                }}
              >
                <div style={{ fontSize: "9px", letterSpacing: "1.2px", color: "#ffb3b3", textTransform: "uppercase", fontWeight: "700" }}>
                  Blood Group
                </div>
                <div style={{ fontSize: "17px", fontWeight: "900", color: "#ffffff", marginTop: "2px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <i className="fas fa-tint" style={{ color: "#ff5c5c", fontSize: "14px" }}></i>
                  {member.blood_group || "N/A"}
                </div>
              </div>

              {/* Phone */}
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(212, 175, 55, 0.3)",
                  borderRadius: "12px",
                  padding: "8px 14px",
                  flex: "1 1 130px",
                }}
              >
                <div style={{ fontSize: "9px", letterSpacing: "1.2px", color: "#e5cb7c", textTransform: "uppercase", fontWeight: "700" }}>
                  Phone Number
                </div>
                <div style={{ fontSize: "15px", fontWeight: "700", color: "#ffffff", marginTop: "3px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <i className="fas fa-phone-alt" style={{ color: "#d4af37", fontSize: "12px" }}></i>
                  {member.phone}
                </div>
              </div>
            </div>

            {/* Card Code / Member ID */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
              <span style={{ fontSize: "10px", letterSpacing: "1.2px", color: "#a8986b", textTransform: "uppercase" }}>
                Card ID:
              </span>
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: "13px",
                  fontWeight: "700",
                  color: "#f5dc8f",
                  letterSpacing: "1px",
                }}
              >
                {member.member_code}
              </span>
            </div>
          </div>

          {/* Right QR Code */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: "10px",
                borderRadius: "14px",
                border: "3px solid #d4af37",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.45)",
              }}
            >
              <QRCodeCanvas
                value={member.member_code || member.id}
                size={compact ? 105 : 122}
                bgColor="#ffffff"
                fgColor="#0b0d12"
                level="H"
              />
            </div>
            <div
              style={{
                fontSize: "9px",
                fontWeight: "700",
                letterSpacing: "1.6px",
                color: "#e6ca75",
                marginTop: "8px",
                textTransform: "uppercase",
              }}
            >
              Scan For Benefits
            </div>
          </div>
        </div>

        {/* Footer Strip */}
        <div
          style={{
            marginTop: "18px",
            paddingTop: "12px",
            borderTop: "1px solid rgba(212, 175, 55, 0.22)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "10px",
            color: "#b7a572",
            letterSpacing: "0.8px",
            position: "relative",
            zIndex: 1,
          }}
        >
          <span>UNITY IN COMMUNITY</span>
          <span style={{ color: "#f1d685", fontWeight: "700" }}>jainyouthfoundation.org</span>
        </div>
      </div>

      {/* Download / Print Actions */}
      {showActions && (
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "16px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            style={{
              background: "linear-gradient(135deg, #d4af37 0%, #b58d1e 100%)",
              color: "#111",
              border: "none",
              borderRadius: "10px",
              padding: "10px 20px",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 6px 18px rgba(212, 175, 55, 0.3)",
            }}
          >
            <i className="fas fa-download"></i>
            {downloading ? "Downloading..." : "Download Card"}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            style={{
              background: "#1c1f26",
              color: "#f5dc8f",
              border: "1px solid #d4af37",
              borderRadius: "10px",
              padding: "10px 20px",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <i className="fas fa-print"></i>
            Print Card
          </button>
        </div>
      )}
    </div>
  );
};

export default PremiumMemberCard;
