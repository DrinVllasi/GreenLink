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
    title: (u) => `Welcome back, ${u.business_name || u.name}`,
    text: "Book a parcel, follow it on the bus and watch your CO2 savings grow.",
  },
  driver: {
    title: (u) => `Driver view: ${u.name}`,
    text: "Scan each parcel when you load it and when it arrives. One scan always means the next step.",
  },
  agent: {
    title: (u) => `Station desk: ${u.name}`,
    text: "Scan arriving parcels, then hand them over with the receiver's pickup code.",
  },
  admin: {
    title: () => "Operations overview",
    text: "Live parcel counts and the simulated SMS log.",
  },
};

export default function App() {
  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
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

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    const revealSelector =
      ".card, .hero-main, .hero-side, .stat, .quote-box, " +
      ".parcel-card, .result-card, .tile, .feed-item";
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
    );

    function prepareReveals() {
      document.querySelectorAll(revealSelector).forEach((element) => {
        if (element.dataset.revealReady) return;
        element.dataset.revealReady = "true";
        element.classList.add("reveal-ready");
        observer.observe(element);
      });
    }

    prepareReveals();
    const mutationObserver = new MutationObserver(prepareReveals);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    let frame = null;
    function updateParallax() {
      const offset = Math.max(-18, Math.min(0, window.scrollY * -0.025));
      document.documentElement.style.setProperty("--parallax-y", `${offset}px`);
      frame = null;
    }

    function onScroll() {
      if (frame === null) frame = window.requestAnimationFrame(updateParallax);
    }

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
      document.documentElement.style.removeProperty("--parallax-y");
    };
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

  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-name">
              <span className="brand-mark" aria-hidden="true">
                <span />
              </span>
              GreenLink
            </span>
            <span className="brand-sub">Small parcels, shared routes.</span>
          </div>
          <div className="role-switch">
            <label>
              <span>View as</span>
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
        {currentUser && WELCOME[currentUser.role] && (
          <div className="welcome">
            <div className="welcome-copy">
              <span className="welcome-kicker">{currentUser.role} workspace</span>
              <h1>{WELCOME[currentUser.role].title(currentUser)}</h1>
              <p>{WELCOME[currentUser.role].text}</p>
            </div>
            <div className="welcome-note" aria-label="GreenLink service status">
              <span className="status-dot" aria-hidden="true" />
              <span><strong>Live demo</strong> · shared routes, lighter impact</span>
            </div>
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
        {currentUser && (currentUser.role === "driver" || currentUser.role === "agent") && (
          <ScanScreen user={currentUser} />
        )}
        {currentUser && currentUser.role === "agent" && <PickupScreen />}
        {currentUser && currentUser.role === "admin" && <AdminView />}
      </div>
    </>
  );
}