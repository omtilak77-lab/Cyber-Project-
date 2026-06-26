import { useState, useCallback } from "react";

const INDICATORS = [
  { key: "urgency", label: "Urgency / Fear Tactics" },
  { key: "spoofing", label: "Domain Spoofing" },
  { key: "links", label: "Suspicious Links" },
  { key: "credentials", label: "Credential Harvesting" },
  { key: "grammar", label: "Grammar / Spelling Issues" },
  { key: "impersonation", label: "Brand Impersonation" },
  { key: "attachments", label: "Malicious Attachments" },
  { key: "social_engineering", label: "Social Engineering" },
];

const SEVERITY_CONFIG = {
  SAFE: { color: "#22c55e", bg: "#052e16", border: "#16a34a", label: "SAFE", icon: "✓" },
  SUSPICIOUS: { color: "#f59e0b", bg: "#2d1a00", border: "#d97706", label: "SUSPICIOUS", icon: "⚠" },
  PHISHING: { color: "#ef4444", bg: "#2d0a0a", border: "#dc2626", label: "PHISHING DETECTED", icon: "✕" },
};

const SAMPLE_EMAILS = [
  {
    label: "Suspicious Bank Email",
    subject: "URGENT: Your account has been suspended",
    sender: "security@paypa1-support.com",
    body: `Dear Valued Customer,

We have detected suspicious activity on your account. Your access has been temporarily suspended for your protection.

To restore access immediately, click the link below and verify your information within 24 hours or your account will be PERMANENTLY CLOSED:

http://secure-paypal-login.tk/verify?id=839274

You will need to provide:
- Full name and date of birth
- Credit card number and CVV
- Social Security Number
- Online banking password

This is an automated security alert. Failure to act immediately will result in permanent account termination.

PayPal Security Team`,
  },
  {
    label: "Legitimate Newsletter",
    subject: "Your monthly digest - June 2026",
    sender: "newsletter@medium.com",
    body: `Hi there,

Here are your personalized reading recommendations for this month based on your interests.

Top Stories:
1. The Future of AI in Healthcare
2. Climate Tech Innovations in 2026
3. Getting Started with Rust Programming

Visit medium.com to read the full articles. You can manage your newsletter preferences in your account settings.

Best,
The Medium Team

Unsubscribe | Privacy Policy | medium.com`,
  },
  {
    label: "Prize Scam",
    subject: "You've WON $1,000,000 - Claim NOW!!!",
    sender: "winner@lucky-prize-draw2024.info",
    body: `CONGRATULATIONS!!!

You have been selected as our GRAND PRIZE WINNER for the International Lottery Draw!

Your winning prize: $1,000,000 USD

To claim your prize, you must respond IMMEDIATELY with:
- Your full name and address
- Bank account details for wire transfer
- Copy of your passport
- Processing fee of $250 (required to release funds)

Contact our claims agent at: agent.james@gmail.com

This offer expires in 48 HOURS. Do not share this email with anyone as it may invalidate your claim.

International Lottery Commission`,
  },
];

function ScoreBar({ score }) {
  const color = score >= 70 ? "#ef4444" : score >= 40 ? "#f59e0b" : "#22c55e";
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ background: "#1a1a2e", borderRadius: 6, height: 8, overflow: "hidden" }}>
        <div
          style={{
            width: `${score}%`,
            height: "100%",
            background: color,
            borderRadius: 6,
            transition: "width 1s ease",
          }}
        />
      </div>
    </div>
  );
}

function IndicatorBadge({ found, label }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 12px",
        borderRadius: 6,
        background: found ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.04)",
        border: `1px solid ${found ? "rgba(239,68,68,0.35)" : "rgba(255,255,255,0.08)"}`,
        fontSize: 13,
        color: found ? "#f87171" : "#6b7280",
        fontFamily: "'DM Mono', monospace",
      }}
    >
      <span style={{ fontSize: 10 }}>{found ? "●" : "○"}</span>
      {label}
    </div>
  );
}

export default function PhishingDetector() {
  const [subject, setSubject] = useState("");
  const [sender, setSender] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("analyze");

  const loadSample = (sample) => {
    setSubject(sample.subject);
    setSender(sample.sender);
    setBody(sample.body);
    setResult(null);
    setError(null);
  };

  const analyzeEmail = useCallback(async () => {
    if (!body.trim()) return;
    setLoading(true);
    setResult(null);
    setError(null);

    const prompt = `You are a cybersecurity expert specializing in phishing email detection. Analyze the following email and return a JSON response only.

Email Details:
Subject: ${subject || "(no subject)"}
Sender: ${sender || "(unknown sender)"}
Body:
${body}

Analyze for phishing indicators and return ONLY this JSON structure (no markdown, no explanation):
{
  "verdict": "SAFE" | "SUSPICIOUS" | "PHISHING",
  "risk_score": <0-100 integer>,
  "summary": "<2-3 sentence plain-English explanation of your verdict>",
  "indicators": {
    "urgency": <true|false>,
    "spoofing": <true|false>,
    "links": <true|false>,
    "credentials": <true|false>,
    "grammar": <true|false>,
    "impersonation": <true|false>,
    "attachments": <true|false>,
    "social_engineering": <true|false>
  },
  "red_flags": ["<specific red flag found>", ...],
  "recommendation": "<one-line action recommendation for the recipient>"
}`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const data = await response.json();
      const text = data.content?.map((i) => i.text || "").join("") || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
    } catch (err) {
      setError("Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [subject, sender, body]);

  const severity = result ? SEVERITY_CONFIG[result.verdict] || SEVERITY_CONFIG.SUSPICIOUS : null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0a14",
        color: "#e2e8f0",
        fontFamily: "'Inter', -apple-system, sans-serif",
        padding: "0 0 60px",
      }}
    >
      {/* Header */}
      <div
        style={{
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          gap: 14,
          background: "rgba(10,10,20,0.95)",
          position: "sticky",
          top: 0,
          zIndex: 10,
          backdropFilter: "blur(10px)",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: "linear-gradient(135deg, #6366f1, #a855f7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
            flexShrink: 0,
          }}
        >
          🛡
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.02em" }}>
            PhishGuard
          </div>
          <div style={{ fontSize: 11, color: "#6b7280", fontFamily: "'DM Mono', monospace" }}>
            AI-Powered Email Security
          </div>
        </div>
        <div
          style={{
            marginLeft: "auto",
            fontSize: 11,
            color: "#6366f1",
            fontFamily: "'DM Mono', monospace",
            background: "rgba(99,102,241,0.1)",
            border: "1px solid rgba(99,102,241,0.2)",
            padding: "4px 10px",
            borderRadius: 20,
          }}
        >
          Python ML · Claude AI
        </div>
      </div>

      {/* Hero */}
      <div
        style={{
          textAlign: "center",
          padding: "48px 24px 36px",
          maxWidth: 640,
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "inline-block",
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            color: "#a855f7",
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            background: "rgba(168,85,247,0.1)",
            border: "1px solid rgba(168,85,247,0.2)",
            padding: "5px 14px",
            borderRadius: 20,
            marginBottom: 18,
          }}
        >
          Cybersecurity Project v1.0
        </div>
        <h1
          style={{
            fontSize: "clamp(28px, 5vw, 42px)",
            fontWeight: 800,
            letterSpacing: "-0.03em",
            margin: "0 0 14px",
            lineHeight: 1.15,
            background: "linear-gradient(135deg, #e2e8f0 30%, #a855f7)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Detect Phishing Emails Instantly
        </h1>
        <p style={{ color: "#94a3b8", fontSize: 15, lineHeight: 1.6, margin: 0 }}>
          Paste any suspicious email below. Our AI engine analyzes 8 threat indicators
          and gives you a risk score in seconds.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 16px" }}>
        <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          {["analyze", "samples"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "10px 18px",
                background: "none",
                border: "none",
                borderBottom: `2px solid ${activeTab === tab ? "#6366f1" : "transparent"}`,
                color: activeTab === tab ? "#e2e8f0" : "#6b7280",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 500,
                fontFamily: "inherit",
                marginBottom: -1,
                transition: "all 0.15s",
                textTransform: "capitalize",
              }}
            >
              {tab === "analyze" ? "🔍 Analyze Email" : "📋 Sample Emails"}
            </button>
          ))}
        </div>

        {activeTab === "samples" && (
          <div style={{ display: "grid", gap: 12, marginBottom: 24 }}>
            {SAMPLE_EMAILS.map((s, i) => (
              <button
                key={i}
                onClick={() => { loadSample(s); setActiveTab("analyze"); }}
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 10,
                  padding: "14px 18px",
                  cursor: "pointer",
                  textAlign: "left",
                  color: "#e2e8f0",
                  fontFamily: "inherit",
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(99,102,241,0.4)"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"}
              >
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 12, color: "#6b7280", fontFamily: "'DM Mono', monospace" }}>
                  From: {s.sender}
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                  "{s.subject}"
                </div>
              </button>
            ))}
          </div>
        )}

        {activeTab === "analyze" && (
          <>
            {/* Input Form */}
            <div
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 14,
                overflow: "hidden",
                marginBottom: 20,
              }}
            >
              {/* Sender & Subject */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <div style={{ padding: "14px 18px", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
                  <div style={{ fontSize: 10, color: "#6b7280", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
                    From
                  </div>
                  <input
                    value={sender}
                    onChange={e => setSender(e.target.value)}
                    placeholder="sender@domain.com"
                    style={{
                      width: "100%",
                      background: "none",
                      border: "none",
                      color: "#e2e8f0",
                      fontSize: 13,
                      fontFamily: "'DM Mono', monospace",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div style={{ padding: "14px 18px" }}>
                  <div style={{ fontSize: 10, color: "#6b7280", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
                    Subject
                  </div>
                  <input
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Email subject line..."
                    style={{
                      width: "100%",
                      background: "none",
                      border: "none",
                      color: "#e2e8f0",
                      fontSize: 13,
                      fontFamily: "inherit",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {/* Body */}
              <div style={{ padding: "14px 18px" }}>
                <div style={{ fontSize: 10, color: "#6b7280", fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
                  Email Body
                </div>
                <textarea
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  placeholder="Paste the full email content here..."
                  rows={10}
                  style={{
                    width: "100%",
                    background: "none",
                    border: "none",
                    color: "#e2e8f0",
                    fontSize: 13,
                    fontFamily: "'DM Mono', monospace",
                    lineHeight: 1.7,
                    resize: "vertical",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={analyzeEmail}
                disabled={!body.trim() || loading}
                style={{
                  flex: 1,
                  padding: "14px",
                  borderRadius: 10,
                  border: "none",
                  background: body.trim() && !loading
                    ? "linear-gradient(135deg, #6366f1, #a855f7)"
                    : "rgba(255,255,255,0.06)",
                  color: body.trim() && !loading ? "white" : "#4b5563",
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: body.trim() && !loading ? "pointer" : "not-allowed",
                  fontFamily: "inherit",
                  letterSpacing: "-0.01em",
                  transition: "opacity 0.15s",
                }}
              >
                {loading ? "⟳  Analyzing..." : "🔍  Analyze for Phishing"}
              </button>
              {(subject || sender || body) && (
                <button
                  onClick={() => { setSubject(""); setSender(""); setBody(""); setResult(null); setError(null); }}
                  style={{
                    padding: "14px 18px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.08)",
                    background: "rgba(255,255,255,0.03)",
                    color: "#6b7280",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    fontSize: 13,
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </>
        )}

        {/* Error */}
        {error && (
          <div style={{
            marginTop: 20,
            padding: "14px 18px",
            borderRadius: 10,
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.2)",
            color: "#f87171",
            fontSize: 14,
          }}>
            {error}
          </div>
        )}

        {/* Results */}
        {result && severity && (
          <div style={{ marginTop: 24 }}>
            {/* Verdict Banner */}
            <div
              style={{
                padding: "20px 24px",
                borderRadius: 12,
                background: severity.bg,
                border: `1px solid ${severity.border}`,
                marginBottom: 16,
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: severity.color,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 800,
                  color: "white",
                  flexShrink: 0,
                }}
              >
                {severity.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <div style={{ fontWeight: 800, fontSize: 18, color: severity.color, letterSpacing: "-0.02em" }}>
                    {severity.label}
                  </div>
                  <div style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 12,
                    color: severity.color,
                    background: `${severity.color}22`,
                    padding: "2px 8px",
                    borderRadius: 20,
                  }}>
                    Risk Score: {result.risk_score}/100
                  </div>
                </div>
                <ScoreBar score={result.risk_score} />
              </div>
            </div>

            {/* Summary */}
            <div
              style={{
                padding: "16px 20px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                marginBottom: 16,
                fontSize: 14,
                lineHeight: 1.7,
                color: "#cbd5e1",
              }}
            >
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#6b7280", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
                Analysis Summary
              </div>
              {result.summary}
            </div>

            {/* Threat Indicators */}
            <div
              style={{
                padding: "16px 20px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                marginBottom: 16,
              }}
            >
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#6b7280", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 14 }}>
                Threat Indicators ({INDICATORS.filter(i => result.indicators[i.key]).length}/{INDICATORS.length} detected)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {INDICATORS.map((ind) => (
                  <IndicatorBadge key={ind.key} found={result.indicators[ind.key]} label={ind.label} />
                ))}
              </div>
            </div>

            {/* Red Flags */}
            {result.red_flags?.length > 0 && (
              <div
                style={{
                  padding: "16px 20px",
                  borderRadius: 10,
                  background: "rgba(239,68,68,0.05)",
                  border: "1px solid rgba(239,68,68,0.15)",
                  marginBottom: 16,
                }}
              >
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#f87171", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>
                  Red Flags Found
                </div>
                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
                  {result.red_flags.map((flag, i) => (
                    <li key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, color: "#fca5a5", lineHeight: 1.5 }}>
                      <span style={{ color: "#ef4444", marginTop: 2, flexShrink: 0 }}>▸</span>
                      {flag}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommendation */}
            {result.recommendation && (
              <div
                style={{
                  padding: "14px 18px",
                  borderRadius: 10,
                  background: "rgba(99,102,241,0.08)",
                  border: "1px solid rgba(99,102,241,0.2)",
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                }}
              >
                <span style={{ fontSize: 16, flexShrink: 0 }}>💡</span>
                <div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#818cf8", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>
                    Recommendation
                  </div>
                  <div style={{ fontSize: 13, color: "#a5b4fc", lineHeight: 1.6 }}>{result.recommendation}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer info */}
        <div style={{
          marginTop: 40,
          padding: "16px 20px",
          borderRadius: 10,
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.05)",
          fontSize: 12,
          color: "#4b5563",
          lineHeight: 1.8,
          fontFamily: "'DM Mono', monospace",
        }}>
          <div style={{ color: "#6b7280", marginBottom: 6 }}>HOW IT WORKS</div>
          Python NLP preprocessing → Feature extraction (8 indicators) → Claude AI classification → Risk scoring → Verdict
        </div>
      </div>
    </div>
  );
}
