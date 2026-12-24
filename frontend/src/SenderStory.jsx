import { useEffect, useRef, useState } from "react";
import "./SenderStory.css";

const CHAPTERS = [
  {
    eyebrow: "01 · The route",
    title: "Your parcel takes a lighter route",
    text: "Scroll to send 5 kg from Prishtinë to Prizren.",
  },
  {
    eyebrow: "02 · The shared journey",
    title: "It joins a route already moving",
    text: "The parcel uses space that would otherwise be empty.",
  },
  {
    eyebrow: "03 · The impact",
    title: "No extra trip on the road",
    text: "The journey avoids a separate delivery trip.",
  },
  {
    eyebrow: "04 · The handover",
    title: "Collected in Prizren",
    text: "The receiver confirms the pickup code and your green credits are issued.",
  },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function scrollToBooking() {
  document.getElementById("send-parcel")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

export default function SenderStory() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [weight, setWeight] = useState(5);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    let frame = null;

    function updateStory() {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = clamp(-rect.top / scrollable, 0, 1);
      const nextChapter = Math.min(CHAPTERS.length - 1, Math.floor(progress * CHAPTERS.length));

      stage.style.setProperty("--story-progress", progress.toFixed(4));
      stage.style.setProperty("--story-parallax", `${(progress * -55).toFixed(2)}px`);
      setChapter((current) => (current === nextChapter ? current : nextChapter));
      frame = null;
    }

    function onScroll() {
      if (frame === null) frame = window.requestAnimationFrame(updateStory);
    }

    updateStory();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  const price = (1 + 0.03 * 82.6 + 0.2 * weight).toFixed(2);
  const co2 = (3.717 - 0.02478 * weight).toFixed(2);
  const credits = Math.round(Number(co2) * 10);
  const activeChapter = CHAPTERS[chapter];

  return (
    <section className="sender-story" ref={sectionRef} aria-label="GreenLink parcel story">
      <div className="story-stage" ref={stageRef} data-chapter={chapter}>
        <div className="story-progress" aria-hidden="true" />
        <div className="story-sky" aria-hidden="true">
          <span className="story-sun" />
        </div>

        <svg className="story-landscape" viewBox="0 0 1200 420" preserveAspectRatio="none"
          aria-hidden="true">
          <path className="story-mountain story-mountain-far"
            d="M0 310 L180 105 L350 275 L560 80 L760 290 L955 125 L1200 300 V420 H0 Z" />
          <path className="story-mountain story-mountain-mid"
            d="M0 360 Q180 225 355 350 T730 330 T1100 350 T1400 320 V420 H0 Z" />
          <path className="story-mountain story-mountain-near"
            d="M0 390 Q230 315 455 390 T900 370 T1320 390 V420 H0 Z" />
        </svg>

        <div className="story-route" aria-hidden="true">
          <span className="story-route-origin">Prishtinë</span>
          <span className="story-route-destination">Prizren</span>
          <span className="story-parcel">
            <span />
          </span>
        </div>

        <div className="story-copy" aria-live="polite">
          <span className="story-eyebrow">{activeChapter.eyebrow}</span>
          <h2>{activeChapter.title}</h2>
          <p>{activeChapter.text}</p>
          {chapter === 2 && (
            <div className="story-impact">
              <strong>{co2} kg</strong>
              <span>CO2 avoided, estimated</span>
            </div>
          )}
        </div>

        <div className="story-chapter-count" aria-hidden="true">
          0{chapter + 1} / 04
        </div>
      </div>

      <div className="story-chapters" aria-hidden="true">
        {CHAPTERS.map((item, index) => (
          <div className="story-chapter" key={item.title} data-chapter={index} />
        ))}
      </div>

      <div className="story-ticket-section">
        <div className="story-ticket-copy">
          <span className="story-eyebrow">Live parcel preview</span>
          <h2>How heavy is it?</h2>
          <p>Drag to see the ticket change. This preview does not book a parcel.</p>
          <label htmlFor="story-weight">Weight in kg</label>
          <input
            id="story-weight"
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={weight}
            onChange={(event) => setWeight(Number(event.target.value))}
          />
          <div className="story-weight-readout">
            <strong>{weight} kg</strong>
            <span>Prishtinë → Prizren</span>
          </div>
          <button type="button" onClick={scrollToBooking}>Continue to booking</button>
        </div>

        <div className="story-ticket" aria-live="polite">
          <span className="story-ticket-label">GreenLink preview ticket</span>
          <div className="story-ticket-route">
            <span>Prishtinë</span>
            <span className="story-ticket-arrow">→</span>
            <span>Prizren</span>
          </div>
          <strong className="story-ticket-price">{price} €</strong>
          <div className="story-ticket-rule" />
          <div className="story-ticket-metrics">
            <div><strong>{co2} kg</strong><span>CO2 avoided</span></div>
            <div><strong>{credits}</strong><span>green credits</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
