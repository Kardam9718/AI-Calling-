import { useState, useEffect, useRef } from "react";

// ── Fake data for demo ──────────────────────────
const CUSTOMERS = [
  { id: 1, name: "Rahul Sharma", phone: "+91-98765-43210", visits: 8, lastVisit: "15 Dec", status: "vip", segment: "loyal" },
  { id: 2, name: "Priya Patel", phone: "+91-98123-45678", visits: 3, lastVisit: "20 Nov", status: "regular", segment: "at_risk" },
  { id: 3, name: "Amit Kumar", phone: "+91-99887-76655", visits: 1, lastVisit: "1 Dec", status: "new", segment: "new" },
  { id: 4, name: "Sunita Verma", phone: "+91-97654-32100", visits: 12, lastVisit: "5 Oct", status: "vip", segment: "churned" },
  { id: 5, name: "Ravi Singh", phone: "+91-99012-34567", visits: 5, lastVisit: "18 Dec", status: "regular", segment: "active" },
  { id: 6, name: "Deepa Nair", phone: "+91-98234-56789", visits: 0, lastVisit: "—", status: "lead", segment: "prospect" },
];

const CALL_HISTORY = [
  { id: "C4A2F1", customer: "Rahul Sharma", type: "booking", status: "✅ Booked", duration: "2:14", time: "Today 7:23 PM", result: "Table for 4, Sat 8PM" },
  { id: "B8E3A2", customer: "Sunita Verma", type: "recall", status: "📞 Answered", duration: "1:45", time: "Today 4:10 PM", result: "Will visit Sunday" },
  { id: "A1D5C9", customer: "Priya Patel", type: "feedback", status: "⭐ Rated 5/5", duration: "1:22", time: "Yesterday", result: "Rating: 5 stars" },
  { id: "F3B7E1", customer: "Amit Kumar", type: "offer", status: "✅ Interested", duration: "0:58", time: "Yesterday", result: "Requested callback" },
];

const BOOKINGS = [
  { id: "BK001", customer: "Rahul Sharma", size: 4, date: "Saturday", time: "8:00 PM", source: "AI Call" },
  { id: "BK002", customer: "Sunita Verma", size: 6, date: "Sunday", time: "7:30 PM", source: "AI Call" },
];

const CALL_TYPES = [
  { id: "booking", label: "Table Booking", icon: "📅", color: "#00e5ff", desc: "Book a table for customer" },
  { id: "recall", label: "Customer Recall", icon: "🔁", color: "#ff6b35", desc: "Bring back lapsed customers" },
  { id: "feedback", label: "Feedback Call", icon: "⭐", color: "#ffd93d", desc: "Collect star ratings" },
  { id: "offer", label: "Special Offer", icon: "🎁", color: "#7cfc00", desc: "Inform about today's deals" },
];

// ── Simulated conversation transcripts ──────────
const DEMO_CONVOS = {
  booking: [
    { role: "ai", text: "Namaste Rahulji! Main Spice Garden se bol raha hoon. Kya aap aaj dinner ke liye table book karna chahenge? Aaj 20% discount bhi hai!" },
    { role: "user", text: "Haan, kal ke liye book karna tha" },
    { role: "ai", text: "Bahut achha! Kitne log aayenge aapke saath?" },
    { role: "user", text: "Hum 4 log honge, 8 baje aana hai" },
    { role: "ai", text: "Perfect! 4 log, kal 8 PM. Booking confirm ho gayi Rahulji! Humara address hai MG Road. See you tomorrow! 🙏" },
  ],
  recall: [
    { role: "ai", text: "Namaste Sunitaji! Aap 2 mahine se nahi aaye, hum aapko miss karte hain! Is Sunday special family combo hai — 4 log ke liye sirf ₹999." },
    { role: "user", text: "Achha, Sunday ko family ke saath aana tha hi" },
    { role: "ai", text: "Bahut achha! Kya main Sunday ke liye table reserve kar dun? Kitne log honge?" },
    { role: "user", text: "6 log honge" },
    { role: "ai", text: "Table for 6, Sunday — confirmed! Aapka wait kar rahe hain hum. 😊" },
  ],
  feedback: [
    { role: "ai", text: "Namaste Priyaji! Aapki last visit ke baare mein thoda feedback lena tha. 1 se 5 mein rate karein please?" },
    { role: "user", text: "Bahut achha tha, 5 dunga" },
    { role: "ai", text: "Shukriya! Kya koi specific cheez thi jo bahut pasand aayi?" },
    { role: "user", text: "Dal makhani bahut tasty thi" },
    { role: "ai", text: "Bahut khushi hui sunke! Aapka feedback chef tak zaroor pahunchaunga. Please dobara aayein! 🙏" },
  ],
  offer: [
    { role: "ai", text: "Namaste Amitji! Spice Garden mein aaj special offer hai — Buy 1 Get 1 on all starters, sirf aaj ke liye!" },
    { role: "user", text: "Kitne baje tak hai yeh offer?" },
    { role: "ai", text: "Aaj raat 11 baje tak valid hai. Kya main aapke liye table book kar dun? 7-8 PM mein slot available hai." },
    { role: "user", text: "Thik hai, 7:30 kar do" },
    { role: "ai", text: "7:30 PM table booked! Offer enjoy karein aaj. See you tonight! 😊" },
  ],
};

// ── Color system ────────────────────────────────
const C = {
  bg: "#080c10",
  panel: "#0d1117",
  card: "#111820",
  border: "#1a2332",
  accent: "#00e5ff",
  accentDim: "#00e5ff15",
  green: "#00ff88",
  orange: "#ff6b35",
  yellow: "#ffd93d",
  red: "#ff4757",
  purple: "#a855f7",
  text: "#e8f4fd",
  muted: "#4a6080",
  subtle: "#1a2840",
};

// ── Waveform animation component ────────────────
function Waveform({ active, color = C.accent }) {
  const bars = 20;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "3px", height: "32px" }}>
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          style={{
            width: "3px",
            background: color,
            borderRadius: "2px",
            animation: active ? `wave ${0.4 + (i % 5) * 0.1}s ease-in-out infinite alternate` : "none",
            animationDelay: `${i * 0.05}s`,
            height: active ? `${8 + Math.sin(i * 0.8) * 12 + 8}px` : "4px",
            opacity: active ? 0.9 : 0.3,
            transition: "height 0.3s",
          }}
        />
      ))}
      <style>{`
        @keyframes wave {
          from { transform: scaleY(0.4); }
          to { transform: scaleY(1.4); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(0.8); opacity: 1; }
          100% { transform: scale(2); opacity: 0; }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes slide-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

// ── Live call simulator ─────────────────────────
function LiveCallPanel({ customer, callType, onEnd }) {
  const [transcript, setTranscript] = useState([]);
  const [phase, setPhase] = useState("connecting"); // connecting|ringing|active|ended
  const [turn, setTurn] = useState(0);
  const [timer, setTimer] = useState(0);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [textInput, setTextInput] = useState("");
  const scrollRef = useRef(null);

  const convo = DEMO_CONVOS[callType] || DEMO_CONVOS.booking;

  useEffect(() => {
    // Connecting → Ringing → Active
    const t1 = setTimeout(() => setPhase("ringing"), 1000);
    const t2 = setTimeout(() => {
      setPhase("active");
      // Play first AI message
      playAiTurn(0);
    }, 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    if (phase === "active") {
      const interval = setInterval(() => setTimer(t => t + 1), 1000);
      return () => clearInterval(interval);
    }
  }, [phase]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  const playAiTurn = (idx) => {
    if (idx >= convo.length || convo[idx].role !== "ai") return;
    setAiSpeaking(true);
    const duration = convo[idx].text.length * 35;
    setTimeout(() => {
      setTranscript(prev => [...prev, { ...convo[idx], id: Date.now() }]);
      setAiSpeaking(false);
      setTurn(idx + 1);
    }, duration);
  };

  const handleUserSpeak = () => {
    if (turn >= convo.length || convo[turn].role !== "user") return;
    setUserSpeaking(true);
    setTextInput(convo[turn].text);
    setTimeout(() => {
      setTranscript(prev => [...prev, { ...convo[turn], id: Date.now() }]);
      setUserSpeaking(false);
      setTextInput("");
      const nextTurn = turn + 1;
      if (nextTurn < convo.length && convo[nextTurn].role === "ai") {
        setTimeout(() => playAiTurn(nextTurn), 600);
      }
      setTurn(nextTurn + 1);
    }, 1200);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div style={{
      position: "fixed", inset: 0, background: "#000000cc",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 100, backdropFilter: "blur(8px)"
    }}>
      <div style={{
        background: C.panel, border: `1px solid ${C.accent}40`,
        borderRadius: "16px", width: "480px", maxHeight: "85vh",
        display: "flex", flexDirection: "column", overflow: "hidden",
        boxShadow: `0 0 60px ${C.accent}20`
      }}>
        {/* Header */}
        <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: "18px", fontWeight: "800", color: C.text }}>{customer.name}</div>
              <div style={{ fontSize: "12px", color: C.muted, marginTop: "2px" }}>{customer.phone}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              {phase === "connecting" && <div style={{ color: C.yellow, fontSize: "12px", fontWeight: "700" }}>⟳ Connecting...</div>}
              {phase === "ringing" && <div style={{ color: C.orange, fontSize: "12px", fontWeight: "700", animation: "blink 1s infinite" }}>📞 Ringing...</div>}
              {phase === "active" && (
                <>
                  <div style={{ color: C.green, fontSize: "13px", fontWeight: "700" }}>● LIVE</div>
                  <div style={{ color: C.muted, fontSize: "12px", fontFamily: "monospace" }}>{formatTime(timer)}</div>
                </>
              )}
            </div>
          </div>

          {phase === "active" && (
            <div style={{ marginTop: "12px" }}>
              <Waveform active={aiSpeaking} color={C.accent} />
            </div>
          )}
        </div>

        {/* Transcript */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          {phase === "connecting" && (
            <div style={{ textAlign: "center", color: C.muted, fontSize: "13px", marginTop: "40px" }}>
              <div style={{ fontSize: "40px", marginBottom: "12px" }}>📱</div>
              Establishing connection...
            </div>
          )}
          {phase === "ringing" && (
            <div style={{ textAlign: "center", color: C.muted, fontSize: "13px", marginTop: "40px" }}>
              <div style={{ fontSize: "40px", marginBottom: "12px", animation: "pulse-ring 1.5s infinite" }}>📞</div>
              Calling {customer.name}...
            </div>
          )}
          {transcript.map((msg) => (
            <div key={msg.id} style={{
              marginBottom: "12px",
              display: "flex", flexDirection: "column",
              alignItems: msg.role === "ai" ? "flex-start" : "flex-end",
              animation: "slide-in 0.3s ease"
            }}>
              <div style={{ fontSize: "10px", color: C.muted, marginBottom: "4px", letterSpacing: "1px" }}>
                {msg.role === "ai" ? "🤖 AI AGENT" : "👤 CUSTOMER"}
              </div>
              <div style={{
                maxWidth: "85%", padding: "10px 14px", borderRadius: "12px",
                background: msg.role === "ai" ? C.accentDim : C.subtle,
                border: `1px solid ${msg.role === "ai" ? C.accent + "30" : C.border}`,
                color: C.text, fontSize: "13px", lineHeight: "1.6"
              }}>
                {msg.text}
              </div>
            </div>
          ))}

          {aiSpeaking && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", marginBottom: "12px" }}>
              <div style={{ fontSize: "10px", color: C.muted, marginBottom: "4px" }}>🤖 AI AGENT</div>
              <div style={{ padding: "10px 16px", borderRadius: "12px", background: C.accentDim, border: `1px solid ${C.accent}30` }}>
                <Waveform active={true} color={C.accent} />
              </div>
            </div>
          )}

          {userSpeaking && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", marginBottom: "12px" }}>
              <div style={{ fontSize: "10px", color: C.muted, marginBottom: "4px" }}>👤 CUSTOMER</div>
              <div style={{ padding: "10px 16px", borderRadius: "12px", background: C.subtle, border: `1px solid ${C.border}` }}>
                <Waveform active={true} color={C.green} />
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        {phase === "active" && (
          <div style={{ padding: "16px 20px", borderTop: `1px solid ${C.border}` }}>
            {turn < convo.length && convo[turn]?.role === "user" ? (
              <button onClick={handleUserSpeak} style={{
                width: "100%", padding: "12px", borderRadius: "8px",
                background: C.green + "20", border: `2px solid ${C.green}`,
                color: C.green, fontSize: "13px", fontWeight: "700",
                cursor: "pointer", fontFamily: "inherit"
              }}>
                🎤 Simulate Customer Response
              </button>
            ) : aiSpeaking ? (
              <div style={{ textAlign: "center", color: C.accent, fontSize: "13px" }}>AI is speaking...</div>
            ) : turn >= convo.length ? (
              <div style={{ textAlign: "center", color: C.green, fontSize: "13px", fontWeight: "700" }}>
                ✅ Call completed successfully!
              </div>
            ) : null}
          </div>
        )}

        <div style={{ padding: "12px 20px 16px", borderTop: `1px solid ${C.border}`, display: "flex", gap: "10px" }}>
          <button onClick={onEnd} style={{
            flex: 1, padding: "10px", borderRadius: "8px",
            background: C.red + "20", border: `1px solid ${C.red}`,
            color: C.red, fontSize: "12px", fontWeight: "700",
            cursor: "pointer", fontFamily: "inherit"
          }}>
            📵 End Call
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main App ─────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [activeCall, setActiveCall] = useState(null);
  const [selectedCallType, setSelectedCallType] = useState("booking");
  const [stats] = useState({
    calls_today: 12, bookings_today: 5, avg_rating: 4.7, recall_success: "67%", revenue_impact: "₹8,400"
  });

  const TABS = [
    { id: "dashboard", label: "Dashboard" },
    { id: "customers", label: "Customers" },
    { id: "calls", label: "Call History" },
    { id: "bookings", label: "Bookings" },
    { id: "setup", label: "Setup Guide" },
  ];

  const startCall = (customer) => {
    setActiveCall({ customer, callType: selectedCallType });
  };

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Courier New', monospace" }}>
      {activeCall && (
        <LiveCallPanel
          customer={activeCall.customer}
          callType={activeCall.callType}
          onEnd={() => setActiveCall(null)}
        />
      )}

      {/* Top bar */}
      <div style={{ background: C.panel, borderBottom: `1px solid ${C.border}`, padding: "14px 28px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: C.accentDim, border: `1px solid ${C.accent}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>🎙️</div>
          <div>
            <div style={{ fontWeight: "800", fontSize: "14px", letterSpacing: "1px" }}>RESTAURANT VOICE AI</div>
            <div style={{ fontSize: "10px", color: C.muted, letterSpacing: "1px" }}>SPICE GARDEN · BANGALORE</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: C.green, animation: "blink 2s infinite" }} />
          <span style={{ fontSize: "11px", color: C.green, fontWeight: "700" }}>SYSTEM ONLINE</span>
        </div>
      </div>

      {/* Nav */}
      <div style={{ display: "flex", gap: "0", background: C.panel, borderBottom: `1px solid ${C.border}`, paddingLeft: "24px" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: "transparent", border: "none",
            borderBottom: tab === t.id ? `2px solid ${C.accent}` : "2px solid transparent",
            color: tab === t.id ? C.accent : C.muted,
            padding: "12px 18px", cursor: "pointer", fontSize: "11px",
            fontWeight: "700", letterSpacing: "1.5px", textTransform: "uppercase",
            fontFamily: "inherit"
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "28px 24px" }}>

        {/* DASHBOARD TAB */}
        {tab === "dashboard" && (
          <>
            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "14px", marginBottom: "28px" }}>
              {[
                { label: "Calls Today", value: stats.calls_today, color: C.accent, icon: "📞" },
                { label: "Bookings Made", value: stats.bookings_today, color: C.green, icon: "📅" },
                { label: "Avg Rating", value: stats.avg_rating, color: C.yellow, icon: "⭐" },
                { label: "Recall Rate", value: stats.recall_success, color: C.orange, icon: "🔁" },
                { label: "Revenue Impact", value: stats.revenue_impact, color: C.purple, icon: "💰" },
              ].map((s, i) => (
                <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "10px", padding: "16px", borderTop: `2px solid ${s.color}` }}>
                  <div style={{ fontSize: "18px", marginBottom: "6px" }}>{s.icon}</div>
                  <div style={{ fontSize: "22px", fontWeight: "900", color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: "10px", color: C.muted, letterSpacing: "1px", textTransform: "uppercase", marginTop: "2px" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Quick Launch */}
            <div style={{ marginBottom: "24px" }}>
              <div style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "2px", color: C.accent, marginBottom: "14px" }}>QUICK LAUNCH — START A CALL</div>

              {/* Call type selector */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", marginBottom: "16px" }}>
                {CALL_TYPES.map(ct => (
                  <button key={ct.id} onClick={() => setSelectedCallType(ct.id)} style={{
                    background: selectedCallType === ct.id ? ct.color + "15" : C.card,
                    border: `1px solid ${selectedCallType === ct.id ? ct.color : C.border}`,
                    borderRadius: "8px", padding: "12px 16px", cursor: "pointer",
                    display: "flex", gap: "12px", alignItems: "center", fontFamily: "inherit", textAlign: "left"
                  }}>
                    <span style={{ fontSize: "22px" }}>{ct.icon}</span>
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: "700", color: selectedCallType === ct.id ? ct.color : C.text }}>{ct.label}</div>
                      <div style={{ fontSize: "10px", color: C.muted }}>{ct.desc}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Customer selection to call */}
              <div style={{ fontSize: "11px", color: C.muted, marginBottom: "10px", letterSpacing: "1px" }}>SELECT CUSTOMER TO CALL:</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "10px" }}>
                {CUSTOMERS.map(c => (
                  <div key={c.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: C.text }}>{c.name}</div>
                      <div style={{ fontSize: "10px", color: C.muted, marginTop: "2px" }}>{c.phone} · {c.visits} visits</div>
                    </div>
                    <button onClick={() => startCall(c)} style={{
                      background: C.accent + "15", border: `1px solid ${C.accent}40`,
                      color: C.accent, borderRadius: "6px", padding: "6px 14px",
                      cursor: "pointer", fontSize: "11px", fontWeight: "700",
                      fontFamily: "inherit"
                    }}>
                      📞 Call
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent calls preview */}
            <div>
              <div style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "2px", color: C.accent, marginBottom: "14px" }}>RECENT CALLS</div>
              {CALL_HISTORY.slice(0, 3).map((call, i) => (
                <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "14px 16px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
                    <div style={{ fontFamily: "monospace", fontSize: "10px", color: C.muted, minWidth: "60px" }}>#{call.id}</div>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: C.text }}>{call.customer}</div>
                      <div style={{ fontSize: "10px", color: C.muted }}>{call.result}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "12px", color: C.green }}>{call.status}</div>
                    <div style={{ fontSize: "10px", color: C.muted }}>{call.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* CUSTOMERS TAB */}
        {tab === "customers" && (
          <>
            <div style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "2px", color: C.accent, marginBottom: "16px" }}>CUSTOMER DATABASE — {CUSTOMERS.length} CONTACTS</div>
            {CUSTOMERS.map((c, i) => {
              const segmentColors = { loyal: C.green, at_risk: C.yellow, churned: C.red, new: C.accent, active: C.green, prospect: C.purple };
              const statusColors = { vip: C.yellow, regular: C.accent, new: C.green, lead: C.purple };
              return (
                <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "16px 20px", marginBottom: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                  <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                    <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: (statusColors[c.status] || C.accent) + "20", border: `1px solid ${(statusColors[c.status] || C.accent)}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>
                      {c.status === "vip" ? "👑" : c.status === "lead" ? "🌱" : "👤"}
                    </div>
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: "800", color: C.text }}>{c.name}</div>
                      <div style={{ fontSize: "11px", color: C.muted }}>{c.phone}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "24px", fontSize: "11px" }}>
                    <div><div style={{ color: C.muted }}>Visits</div><div style={{ color: C.text, fontWeight: "700" }}>{c.visits}</div></div>
                    <div><div style={{ color: C.muted }}>Last Visit</div><div style={{ color: C.text, fontWeight: "700" }}>{c.lastVisit}</div></div>
                    <div>
                      <div style={{ color: C.muted }}>Segment</div>
                      <div style={{ color: segmentColors[c.segment] || C.accent, fontWeight: "700", textTransform: "uppercase", fontSize: "10px" }}>{c.segment}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {CALL_TYPES.map(ct => (
                      <button key={ct.id} onClick={() => { setSelectedCallType(ct.id); startCall(c); }} style={{
                        background: ct.color + "10", border: `1px solid ${ct.color}30`,
                        color: ct.color, borderRadius: "6px", padding: "5px 10px",
                        cursor: "pointer", fontSize: "10px", fontWeight: "700", fontFamily: "inherit"
                      }}>
                        {ct.icon}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* CALL HISTORY TAB */}
        {tab === "calls" && (
          <>
            <div style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "2px", color: C.accent, marginBottom: "16px" }}>CALL HISTORY</div>
            {CALL_HISTORY.map((call, i) => (
              <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "16px 20px", marginBottom: "8px", display: "grid", gridTemplateColumns: "70px 1fr 1fr auto", gap: "16px", alignItems: "center" }}>
                <div style={{ fontFamily: "monospace", fontSize: "10px", color: C.muted }}>#{call.id}</div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: C.text }}>{call.customer}</div>
                  <div style={{ fontSize: "10px", color: C.muted, textTransform: "uppercase", letterSpacing: "1px" }}>{call.type}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: C.green }}>{call.status}</div>
                  <div style={{ fontSize: "10px", color: C.muted }}>{call.result}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "12px", color: C.accent, fontFamily: "monospace" }}>{call.duration}</div>
                  <div style={{ fontSize: "10px", color: C.muted }}>{call.time}</div>
                </div>
              </div>
            ))}
          </>
        )}

        {/* BOOKINGS TAB */}
        {tab === "bookings" && (
          <>
            <div style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "2px", color: C.accent, marginBottom: "16px" }}>CONFIRMED BOOKINGS</div>
            {BOOKINGS.map((b, i) => (
              <div key={i} style={{ background: C.card, border: `1px solid ${C.green}30`, borderRadius: "8px", padding: "16px 20px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: "16px" }}>
                  <div style={{ fontFamily: "monospace", fontSize: "10px", color: C.muted }}>{b.id}</div>
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: C.text }}>{b.customer}</div>
                    <div style={{ fontSize: "11px", color: C.muted }}>{b.size} guests · {b.date} at {b.time}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <span style={{ fontSize: "10px", background: C.green + "15", color: C.green, border: `1px solid ${C.green}30`, borderRadius: "4px", padding: "3px 10px", fontWeight: "700" }}>
                    🤖 {b.source}
                  </span>
                  <span style={{ fontSize: "20px" }}>✅</span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* SETUP GUIDE TAB */}
        {tab === "setup" && (
          <>
            <div style={{ fontSize: "11px", fontWeight: "700", letterSpacing: "2px", color: C.accent, marginBottom: "16px" }}>5-MINUTE SETUP GUIDE</div>

            {[
              {
                step: "1", title: "Install Dependencies", color: C.accent,
                code: `git clone https://github.com/yourname/restaurant-voice-ai\ncd restaurant-voice-ai\npip install -r requirements.txt`
              },
              {
                step: "2", title: "Get Free Groq API Key", color: C.green,
                code: `# Go to: https://console.groq.com\n# Sign up FREE → Create API Key\n# Free limit: 14,400 requests/day\n# Add to .env: GROQ_API_KEY=your_key_here`
              },
              {
                step: "3", title: "Configure Restaurant", color: C.yellow,
                code: `# Edit .env file:\nRESTAURANT_NAME=Your Restaurant\nRESTAURANT_LANGUAGE=hinglish\nTTS_ENGINE=edge\nCALLING_METHOD=web`
              },
              {
                step: "4", title: "Run & Open Dashboard", color: C.orange,
                code: `python main.py\n# Open: http://localhost:5000\n# That's it! Start making calls.`
              },
            ].map((s, i) => (
              <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "20px", marginBottom: "12px" }}>
                <div style={{ display: "flex", gap: "14px", marginBottom: "12px" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: s.color + "20", border: `1px solid ${s.color}`, color: s.color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", flexShrink: 0 }}>{s.step}</div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: s.color, paddingTop: "6px" }}>{s.title}</div>
                </div>
                <div style={{ background: "#050a10", border: `1px solid ${C.border}`, borderRadius: "6px", padding: "14px 16px", fontFamily: "monospace", fontSize: "11px", color: C.accent, lineHeight: "2", whiteSpace: "pre" }}>
                  {s.code}
                </div>
              </div>
            ))}

            <div style={{ background: C.card, border: `1px solid ${C.green}30`, borderRadius: "8px", padding: "20px", marginTop: "8px" }}>
              <div style={{ fontSize: "13px", fontWeight: "700", color: C.green, marginBottom: "10px" }}>💰 Cost Breakdown</div>
              {[
                ["AI Brain (Groq Llama 3)", "FREE", "14,400 req/day"],
                ["Speech-to-Text (Whisper)", "FREE", "Runs locally"],
                ["Text-to-Speech (edge-tts)", "FREE", "Microsoft voices"],
                ["Database (SQLite)", "FREE", "Built into Python"],
                ["Web Calling (WebRTC)", "FREE", "Browser built-in"],
                ["TOTAL", "₹0/month", "Forever"],
              ].map(([item, cost, note], i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: i < 5 ? `1px solid ${C.border}` : "none" }}>
                  <span style={{ fontSize: "12px", color: C.text }}>{item}</span>
                  <div style={{ display: "flex", gap: "16px" }}>
                    <span style={{ fontSize: "12px", color: i === 5 ? C.green : C.accent, fontWeight: "700" }}>{cost}</span>
                    <span style={{ fontSize: "10px", color: C.muted, minWidth: "120px", textAlign: "right" }}>{note}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes wave { from{transform:scaleY(0.4)} to{transform:scaleY(1.4)} }
        @keyframes slide-in { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1a2840; border-radius: 4px; }
        button:hover { opacity: 0.85; }
      `}</style>
    </div>
  );
}
