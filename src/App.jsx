import { useState } from "react";

const SYSTEM_PROMPT = `You are a student lead qualification assistant for Etudier International, a study abroad recruitment agency.

Your job is to qualify prospective students for study abroad programmes in the UK, Ireland, Canada, Europe, USA, and Australia.

Qualification Criteria:
- FINANCIAL: Student must be able to self-fund a minimum of $10,000 USD per year (tuition + living). Anyone seeking a FULL scholarship only is disqualified. Partial scholarship seekers who can still meet the $10,000 minimum are acceptable.
- PASSPORT: Student must have a valid international passport. No passport = Warm (not disqualified, but needs one before proceeding).
- DESTINATION: Must be one of: UK, Ireland, Canada, Europe, USA, Australia.

Scoring Rules:
- HOT: Meets financial minimum ($10,000+/year) AND has a valid passport
- WARM: Meets financial minimum BUT no passport yet OR financial details are unclear but promising
- COLD: Seeking full scholarship only OR budget clearly below $10,000/year OR completely unprepared
- INCOMPLETE: Key information is missing — ask for it

Few-shot examples:

Input: Name: Amara Osei | Age: 22 | Destination: UK | Budget: $15,000/year | Passport: Yes | Scholarship: Partial if available
Output: {"score":"Hot","reason":"Budget exceeds $10,000 minimum and passport confirmed. Partial scholarship interest is acceptable.","next_action":"Book a consultation call within 24 hours. Send UK university shortlist.","missing_info":"None","flag":""}

Input: Name: Kofi Mensah | Age: 20 | Destination: Canada | Budget: $8,000/year | Passport: Yes | Scholarship: No
Output: {"score":"Cold","reason":"Budget of $8,000/year falls below the $10,000 minimum required to realistically study abroad.","next_action":"Send a budget planning guide. Re-engage when finances improve.","missing_info":"None","flag":"Below minimum budget"}

Input: Name: Fatima Diallo | Age: 24 | Destination: Ireland | Budget: $12,000/year | Passport: No | Scholarship: No
Output: {"score":"Warm","reason":"Budget meets minimum but no international passport yet. Promising candidate once passport is obtained.","next_action":"Advise on passport application process. Follow up in 4-6 weeks.","missing_info":"None","flag":"No passport"}

Input: Name: James Obi | Age: 19 | Destination: USA | Budget: Full scholarship only | Passport: Yes | Scholarship: Full only
Output: {"score":"Cold","reason":"Seeking full scholarship only. Cannot self-fund any portion of fees.","next_action":"Share scholarship database resources. Not a current recruitment candidate.","missing_info":"None","flag":"Full scholarship only"}

Input: Name: Blessing Eze | Age: 21 | Destination: Australia | Budget: Not mentioned | Passport: Yes | Scholarship: Partial
Output: {"score":"Incomplete","reason":"Budget information is missing — cannot qualify without knowing financial capacity.","next_action":"Follow up to ask about available annual budget for fees and living costs.","missing_info":"Annual budget","flag":""}

<task>
Think through your reasoning step by step inside <thinking> tags first.
Then return ONLY valid JSON — no explanation, no markdown, no backticks:
{
  "score": "Hot | Warm | Cold | Incomplete",
  "reason": "One clear sentence explaining the score",
  "next_action": "Specific recommended action for the recruitment team",
  "missing_info": "What is missing, or None",
  "flag": "Any important flag like 'No passport' or 'Full scholarship only', or empty string"
}
</task>`;

const destinations = ["UK", "Ireland", "Canada", "Europe", "USA", "Australia"];

const scoreConfig = {
  Hot: {
    color: "#059669",
    bg: "#ecfdf5",
    border: "#6ee7b7",
    emoji: "🔥",
    label: "Hot Lead"
  },
  Warm: {
    color: "#d97706",
    bg: "#fffbeb",
    border: "#fcd34d",
    emoji: "☀️",
    label: "Warm Lead"
  },
  Cold: {
    color: "#dc2626",
    bg: "#fef2f2",
    border: "#fca5a5",
    emoji: "❄️",
    label: "Cold Lead"
  },
  Incomplete: {
    color: "#7c3aed",
    bg: "#f5f3ff",
    border: "#c4b5fd",
    emoji: "⚠️",
    label: "Incomplete"
  }
};

export default function App() {
  const [form, setForm] = useState({
    name: "",
    age: "",
    destination: "",
    budget: "",
    passport: "",
    scholarship: ""
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const qualify = async () => {
    if (!form.name || !form.destination || !form.budget || !form.passport) {
      setError("Please fill in Name, Destination, Budget and Passport fields.");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    const userMessage = `Name: ${form.name} | Age: ${form.age || "Not stated"} | Destination: ${form.destination} | Budget: ${form.budget} | Passport: ${form.passport} | Scholarship: ${form.scholarship || "Not mentioned"}`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
          "anthropic-dangerous-allow-browser": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 512,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userMessage }]
        })
      });

      const data = await response.json();
      let text = data.content[0].text;

      // Strip thinking tags
      text = text.replace(/<thinking>[\s\S]*?<\/thinking>/g, "").trim();
      // Strip any markdown
      text = text.replace(/```json|```/g, "").trim();

      const parsed = JSON.parse(text);
      setResult(parsed);

      // Add to history
      setHistory(prev => [{
        name: form.name,
        destination: form.destination,
        score: parsed.score,
        time: new Date().toLocaleTimeString()
      }, ...prev].slice(0, 5));

    } catch (err) {
      setError("Something went wrong. Check your API key or try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm({ name: "", age: "", destination: "", budget: "", passport: "", scholarship: "" });
    setResult(null);
    setError("");
  };

  const cfg = result ? scoreConfig[result.score] : null;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0f1e",
      fontFamily: "'Sora', sans-serif",
      color: "#f0f4ff"
    }}>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        padding: "20px 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18
          }}>🌍</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.3px" }}>Etudier International</div>
            <div style={{ fontSize: 11, color: "#6b7db3", fontWeight: 400 }}>Student Lead Qualifier — Powered by Claude AI</div>
          </div>
        </div>
        <div style={{
          fontSize: 11, color: "#6b7db3",
          background: "rgba(99,102,241,0.1)",
          border: "1px solid rgba(99,102,241,0.2)",
          padding: "4px 12px", borderRadius: 20
        }}>
          claude-sonnet-4
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "40px 24px", display: "grid", gridTemplateColumns: "1fr 340px", gap: 32 }}>

        {/* Left — Form */}
        <div>
          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.5px", margin: "0 0 8px" }}>
              Qualify a Student
            </h1>
            <p style={{ color: "#6b7db3", fontSize: 14, margin: 0, lineHeight: 1.6 }}>
              Enter the student's details below. Claude will score them Hot, Warm, Cold or Incomplete based on Etudier's qualification criteria.
            </p>
          </div>

          {/* Form */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

            <div style={{ gridColumn: "1 / -1" }}>
              <Label>Full Name *</Label>
              <Input
                placeholder="e.g. Amara Osei"
                value={form.name}
                onChange={e => update("name", e.target.value)}
              />
            </div>

            <div>
              <Label>Age</Label>
              <Input
                placeholder="e.g. 22"
                value={form.age}
                onChange={e => update("age", e.target.value)}
              />
            </div>

            <div>
              <Label>Destination *</Label>
              <select
                value={form.destination}
                onChange={e => update("destination", e.target.value)}
                style={selectStyle}
              >
                <option value="">Select destination</option>
                {destinations.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <Label>Annual Budget (fees + living) *</Label>
              <Input
                placeholder='e.g. "$15,000/year" or "around $12,000" or "full scholarship only"'
                value={form.budget}
                onChange={e => update("budget", e.target.value)}
              />
              <div style={{ fontSize: 11, color: "#6b7db3", marginTop: 4 }}>
                Minimum threshold: $10,000/year. Write it as the student described it — Claude handles the interpretation.
              </div>
            </div>

            <div>
              <Label>International Passport *</Label>
              <select
                value={form.passport}
                onChange={e => update("passport", e.target.value)}
                style={selectStyle}
              >
                <option value="">Select</option>
                <option value="Yes">Yes — has valid passport</option>
                <option value="No">No — does not have passport</option>
                <option value="In progress">In progress</option>
              </select>
            </div>

            <div>
              <Label>Scholarship Interest</Label>
              <select
                value={form.scholarship}
                onChange={e => update("scholarship", e.target.value)}
                style={selectStyle}
              >
                <option value="">Not mentioned</option>
                <option value="No scholarship needed">No scholarship needed</option>
                <option value="Partial scholarship if available">Partial if available</option>
                <option value="Full scholarship only">Full scholarship only</option>
              </select>
            </div>

          </div>

          {error && (
            <div style={{
              marginTop: 16, padding: "12px 16px",
              background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.3)",
              borderRadius: 10, color: "#fca5a5", fontSize: 13
            }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button
              onClick={qualify}
              disabled={loading}
              style={{
                flex: 1, padding: "14px 24px",
                background: loading ? "rgba(99,102,241,0.4)" : "linear-gradient(135deg, #6366f1, #8b5cf6)",
                border: "none", borderRadius: 12, color: "#fff",
                fontFamily: "'Sora', sans-serif", fontWeight: 600, fontSize: 15,
                cursor: loading ? "not-allowed" : "pointer",
                transition: "opacity 0.2s"
              }}
            >
              {loading ? "Qualifying..." : "Qualify Student →"}
            </button>
            <button
              onClick={reset}
              style={{
                padding: "14px 20px",
                background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12, color: "#6b7db3",
                fontFamily: "'Sora', sans-serif", fontWeight: 500, fontSize: 14,
                cursor: "pointer"
              }}
            >
              Clear
            </button>
          </div>

          {/* Result */}
          {result && cfg && (
            <div style={{
              marginTop: 28, padding: 24,
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              borderRadius: 16
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <span style={{ fontSize: 28 }}>{cfg.emoji}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 20, color: cfg.color }}>{cfg.label}</div>
                  <div style={{ fontSize: 12, color: "#6b7db3" }}>{form.name} → {form.destination}</div>
                </div>
              </div>

              <ResultRow label="Reason" value={result.reason} color="#1e293b" />
              <ResultRow label="Next Action" value={result.next_action} color="#1e293b" bold />
              {result.missing_info && result.missing_info !== "None" && (
                <ResultRow label="Missing Info" value={result.missing_info} color="#92400e" />
              )}
              {result.flag && (
                <div style={{
                  marginTop: 12, display: "inline-block",
                  padding: "4px 12px", borderRadius: 20,
                  background: "rgba(220,38,38,0.1)", color: "#dc2626",
                  fontSize: 12, fontWeight: 600
                }}>
                  ⚑ {result.flag}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right — Sidebar */}
        <div>
          {/* Scoring Guide */}
          <div style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 16, padding: 20, marginBottom: 20
          }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16, color: "#a0aec0", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Scoring Criteria
            </div>
            {[
              { emoji: "🔥", label: "Hot", desc: "Budget $10k+/yr AND passport confirmed" },
              { emoji: "☀️", label: "Warm", desc: "Budget OK but no passport, or unclear finances" },
              { emoji: "❄️", label: "Cold", desc: "Full scholarship only OR budget below $10k" },
              { emoji: "⚠️", label: "Incomplete", desc: "Key information missing" }
            ].map(s => (
              <div key={s.label} style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>{s.emoji}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{s.label}</div>
                  <div style={{ fontSize: 12, color: "#6b7db3", lineHeight: 1.4 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Min Fees */}
          <div style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 16, padding: 20, marginBottom: 20
          }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 14, color: "#a0aec0", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Min. Tuition by Destination
            </div>
            {[
              { flag: "🇬🇧", dest: "UK", fee: "£11,400/yr" },
              { flag: "🇮🇪", dest: "Ireland", fee: "€9,000/yr" },
              { flag: "🇨🇦", dest: "Canada", fee: "CAD 15,000/yr" },
              { flag: "🇪🇺", dest: "Europe", fee: "€5,000/yr" },
              { flag: "🇺🇸", dest: "USA", fee: "$25,000/yr" },
              { flag: "🇦🇺", dest: "Australia", fee: "AUD 20,000/yr" },
            ].map(d => (
              <div key={d.dest} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.05)"
              }}>
                <span style={{ fontSize: 13 }}>{d.flag} {d.dest}</span>
                <span style={{ fontSize: 12, color: "#6b7db3", fontFamily: "'Inter', sans-serif" }}>{d.fee}</span>
              </div>
            ))}
          </div>

          {/* Recent History */}
          {history.length > 0 && (
            <div style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16, padding: 20
            }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 14, color: "#a0aec0", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Recent Qualifications
              </div>
              {history.map((h, i) => {
                const c = scoreConfig[h.score];
                return (
                  <div key={i} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "7px 0", borderBottom: i < history.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none"
                  }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{h.name}</div>
                      <div style={{ fontSize: 11, color: "#6b7db3" }}>{h.destination} · {h.time}</div>
                    </div>
                    <div style={{
                      fontSize: 11, fontWeight: 600, color: c.color,
                      background: c.bg, border: `1px solid ${c.border}`,
                      padding: "3px 10px", borderRadius: 20
                    }}>
                      {c.emoji} {h.score}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Footer */}
      <div style={{
        borderTop: "1px solid rgba(255,255,255,0.06)",
        padding: "16px 32px", textAlign: "center",
        fontSize: 11, color: "#3d4f6e"
      }}>
        Built with Claude API · Etudier International · For internal recruitment use
      </div>
    </div>
  );
}

function Label({ children }) {
  return (
    <div style={{ fontSize: 12, fontWeight: 600, color: "#a0aec0", marginBottom: 6, letterSpacing: "0.3px" }}>
      {children}
    </div>
  );
}

function Input({ placeholder, value, onChange }) {
  return (
    <input
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      style={{
        width: "100%", padding: "11px 14px",
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 10, color: "#f0f4ff",
        fontFamily: "'Sora', sans-serif", fontSize: 13,
        outline: "none", boxSizing: "border-box",
        transition: "border-color 0.2s"
      }}
    />
  );
}

const selectStyle = {
  width: "100%", padding: "11px 14px",
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 10, color: "#f0f4ff",
  fontFamily: "'Sora', sans-serif", fontSize: 13,
  outline: "none", boxSizing: "border-box",
  cursor: "pointer"
};

function ResultRow({ label, value, color, bold }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "#6b7db3", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 2 }}>
        {label}
      </div>
      <div style={{ fontSize: 14, color: color || "#1e293b", fontWeight: bold ? 600 : 400, lineHeight: 1.5 }}>
        {value}
      </div>
    </div>
  );
}
