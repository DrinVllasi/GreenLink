import { useEffect, useState } from "react";
import { getRoutes, getUsers } from "./api";
import SenderScreen from "./SenderScreen";
import ParcelHistory from "./ParcelHistory";
import ScanScreen from "./ScanScreen";
import PickupScreen from "./PickupScreen";
import SenderDashboard from "./SenderDashboard";
import AdminView from "./AdminView";

const WELCOME = {
  sender: {
    kicker: "Sender workspace",
    title: (u) => `Welcome back, ${u.business_name || u.name}`,
    text: "Book a parcel, follow its shared route and watch your CO2 savings grow.",
  },
  driver: {
    kicker: "Driver workspace",
    title: (u) => `Driver view: ${u.name}`,
    text: "Scan each parcel when you load it and when it arrives. One scan always means the next step.",
  },
  agent: {
    kicker: "Station workspace",
    title: (u) => `Station desk: ${u.name}`,
    text: "Scan arriving parcels, then hand them over with the receiver's pickup code.",
  },
  admin: {
    kicker: "Operations workspace",
    title: () => "Operations overview",
    text: "Live parcel counts and the simulated SMS log.",
  },
};

const ROLE_HINTS = {
  sender: "Book and track parcels",
  driver: "Scan parcel movements",
  agent: "Scan and hand over",
  admin: "View live operations",
};

const DEMO_STEPS = [
  { number: "01", role: "Sender", title: "Book a parcel", text: "Create a test parcel and copy its parcel code." },
  { number: "02", role: "Station agent", title: "Scan it four times", text: "Each scan advances it: matched, loaded, in transit, arrived." },
  { number: "03", role: "Station agent", title: "Hand it over", text: "Enter the receiver pickup code shown on the sender's booking result." },
  { number: "04", role: "Sender / admin", title: "See the result", text: "Return to sender for credits, or admin for live parcel counts." },
];

export default function App() {
  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [currentUserId, setCurrentUserId] = useState(
    () => Number(localStorage.getItem("greenlink_user_id")) || null);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    Promise.all([getRoutes(), getUsers()])
      .then(([r, u]) => {
        setRoutes(r);
        setUsers(u);
      })
      .catch((e) => setError(e.message))
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
      });
    return () => clearTimeout(timer);
  }, []);

  const currentUser =
    users.find((u) => u.id === currentUserId) ||
    users.find((u) => u.role === "sender") ||
    null;

  function changeUser(e) {
    const id = Number(e.target.value);
    setCurrentUserId(id);
    localStorage.setItem("greenlink_user_id", String(id));
  }

  function scrollToBooking() {
    document.getElementById("send-parcel")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <div className={`app-shell role-${currentUser?.role || "default"}`}>
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-name"><span className="brand-mark" />GreenLink</span>
            <span className="brand-sub">Small parcels, shared routes.</span>
          </div>
          <div className="role-switch">
            <label>
              <span>Demo role</span>
              <select value={currentUser ? currentUser.id : ""} onChange={changeUser}>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </label>
            {currentUser && <span className="role-badge">{currentUser.role}</span>}
          </div>
        </div>
      </header>

      <div className="page">
        {loading && slow && (
          <p className="notice">
            Waking up the server, this can take up to a minute. Please wait...
          </p>
        )}
        {error && <p className="error">Could not load data: {error}</p>}
        <div className="demo-mode">
          <div>
            <span className="demo-mode-label">Portfolio demo</span>
            <p>GreenLink uses simulated users, SMS, payments and forecast data. Switch roles to test the complete parcel journey.</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            aria-expanded={guideOpen}
            aria-controls="demo-guide"
            onClick={() => setGuideOpen((open) => !open)}
          >
            {guideOpen ? "Hide demo guide" : "How to test this demo"}
          </button>
        </div>

        {guideOpen && (
          <div className="demo-guide" id="demo-guide">
            <div className="demo-guide-head">
              <div>
                <span className="section-kicker">Complete demo journey</span>
                <h2>Test a parcel from booking to pickup</h2>
              </div>
              <p>Keep the parcel code and receiver pickup code from the booking result.</p>
            </div>
            <div className="demo-steps">
              {DEMO_STEPS.map((step) => (
                <div className="demo-step" key={step.number}>
                  <span className="demo-step-number">{step.number}</span>
                  <div>
                    <span className="demo-step-role">{step.role}</span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentUser && WELCOME[currentUser.role] && (
          <div className="welcome">
            <div className="welcome-copy">
              <span className="welcome-kicker">{WELCOME[currentUser.role].kicker}</span>
              <h1>{WELCOME[currentUser.role].title(currentUser)}</h1>
              <p>{WELCOME[currentUser.role].text}</p>
            </div>
            {currentUser.role === "sender" && (
              <div className="welcome-side">
                <button type="button" onClick={scrollToBooking}>Book a parcel</button>
              </div>
            )}
          </div>
        )}

        {currentUser && (
          <div className="role-context" aria-label="Current role explanation">
            <span>{currentUser.role}</span>
            <p>{ROLE_HINTS[currentUser.role]}</p>
          </div>
        )}

        {currentUser && currentUser.role === "sender" && (
          <>
            <SenderDashboard userId={currentUser.id} version={historyVersion} />
            <SenderScreen
              user={currentUser}
              routes={routes}
              onBooked={() => setHistoryVersion((v) => v + 1)}
            />
            <ParcelHistory userId={currentUser.id} version={historyVersion} />
          </>
        )}
        {currentUser && currentUser.role === "driver" && <ScanScreen user={currentUser} />}
        {currentUser && currentUser.role === "agent" && (
          <div className="agent-workspace">
            <ScanScreen user={currentUser} />
            <PickupScreen />
          </div>
        )}
        {currentUser && currentUser.role === "admin" && <AdminView />}
      </div>
    </div>
  );
}