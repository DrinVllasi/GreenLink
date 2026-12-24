import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { scanParcel } from "./api";

function formatTime(iso) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

export default function ScanScreen({ user }) {
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [recent, setRecent] = useState([]);
  const scannerRef = useRef(null);
  const lockRef = useRef(false);

  async function stopCamera() {
    const s = scannerRef.current;
    scannerRef.current = null;
    setCameraOn(false);
    if (s) {
      try { await s.stop(); s.clear(); } catch { /* already stopped */ }
    }
  }

  // turn the camera off when leaving this screen
  useEffect(() => () => { stopCamera(); }, []);

  async function doScan(raw) {
    const c = raw.trim().toUpperCase();
    if (!c) { setError("Enter or scan a parcel code."); return; }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await scanParcel(c);
      setResult(r);
      const p = r.parcel || r;
      setRecent((list) =>
        [{ code: p.code, status: p.status, at: new Date().toISOString() }, ...list].slice(0, 5));
      setCode("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function startCamera() {
    setCameraError(null);
    lockRef.current = false;
    try {
      const scanner = new Html5Qrcode("reader");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (text) => {
          if (lockRef.current) return; // the camera reports the same code many times
          lockRef.current = true;
          stopCamera();
          setCode(text);
          doScan(text);
        },
        () => {} // ignore frames without a readable code
      );
      setCameraOn(true);
    } catch {
      scannerRef.current = null;
      setCameraError(
        "Camera not available. It needs permission and https (or localhost). Use the manual field below.");
    }
  }

  const parcel = result && (result.parcel || result);

  return (
    <div className="card">
      <div className="scan-head">
        <div>
          <span className="section-kicker">{user.role === "agent" ? "Station scan" : "Driver scan"}</span>
          <h2>Scan a parcel</h2>
        </div>

        {user.role === "agent" && (
          <div className="scan-instruction">
            <span>Station sequence</span>
            <p>
              Enter the parcel code once, then press <strong>Scan parcel</strong> four times.
              Each press moves it to the next status: <strong>matched → loaded → in transit → arrived</strong>.
            </p>
          </div>
        )}
        <p className="sub">Each scan advances the parcel to its next step.</p>
      </div>

      <div className="scan-layout">
        <div className="scan-camera">
          <div id="reader" aria-label="Parcel camera scanner"></div>
          <div className="scan-camera-controls">
            {cameraError && <p className="error">{cameraError}</p>}
            {!cameraOn ? (
              <button onClick={startCamera} disabled={busy}>Start camera</button>
            ) : (
              <button className="btn-secondary" onClick={stopCamera}>Stop camera</button>
            )}
          </div>
        </div>

        <div className="scan-manual">
          <span className="section-kicker">Manual entry</span>
          <h3>Type the parcel code</h3>
          <p className="sub">Use this when the camera is unavailable.</p>
          <div className="form-grid">
            <label>Parcel code
              <input value={code} placeholder="GL-123456"
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") doScan(code); }} />
            </label>
            <button onClick={() => doScan(code)} disabled={busy}>
              {busy ? "Scanning..." : "Scan parcel"}
            </button>
          </div>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {parcel && (
        <div className="result-card">
          <div className="success-icon">✓</div>
          <h3>{result.message || "Scanned"}</h3>
          <span className={`pill big-pill status-${parcel.status}`}>{parcel.status.replace("_", " ")}</span>
          {user.role === "agent" && parcel.status !== "arrived" && (
            <p className="scan-next-step">
              Next scan: <strong>{parcel.status === "matched"
                ? "loaded"
                : parcel.status === "loaded"
                  ? "in transit"
                  : parcel.status === "in_transit"
                    ? "arrived"
                    : "continue"}</strong>
            </p>
          )}
          <p className="result-code">{parcel.code}</p>
          <p>{parcel.origin} → {parcel.destination} · {parcel.weight_kg} kg · To: {parcel.receiver_name}</p>
          {parcel.departure && (
            <p className="sub">Bus: {parcel.departure.operator}, departs {formatTime(parcel.departure.departs_at)}
              {" "}({parcel.departure.booked_kg}/{parcel.departure.capacity_kg} kg booked)</p>
          )}
          {result.matched === false && (
            <p className="error">No bus with free space yet. Scan again later to retry matching.</p>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <>
          <h3>Recent scans</h3>
          <ul>
            {recent.map((r, i) => (
              <li key={i}>{r.code} → {r.status.replace("_", " ")} · {formatTime(r.at)}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}