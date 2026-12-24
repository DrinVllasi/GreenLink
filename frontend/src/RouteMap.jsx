const CITIES = {
  "Prishtinë": { x: 330, y: 55, label: -20 },
  "Prizren": { x: 80, y: 205, label: 34 },
  "Ferizaj": { x: 325, y: 195, label: 34 },
  "Gjilan": { x: 525, y: 150, label: 34 },
};

function road(a, b) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 25;
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
}

export default function RouteMap({ origin, destination, dropped }) {
  const from = CITIES[origin];
  const to = CITIES[destination];
  if (!from || !to) return null;
  const path = road(from, to);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <svg className="route-map" viewBox="0 0 600 255" role="img"
      aria-label={`Route from ${origin} to ${destination}`}>
      {["Prizren", "Ferizaj", "Gjilan"].map((c) => (
        <path key={c} className="road" d={road(CITIES["Prishtinë"], CITIES[c])} />
      ))}
      <path key={path} className="road-active" d={path} pathLength="1" />

      {Object.entries(CITIES).map(([name, c]) => {
        const on = name === origin || name === destination;
        return (
          <g key={name} className={on ? "city on" : "city"}>
            <circle cx={c.x} cy={c.y} r={on ? 11 : 7} />
            <text x={c.x} y={c.y + c.label} textAnchor="middle">{name}</text>
          </g>
        );
      })}

      <g key={"bus" + path} transform={still ? `translate(${(from.x + to.x) / 2} ${(from.y + to.y) / 2 - 12})` : undefined}>
        <rect className="bus-body" x="-19" y="-24" width="38" height="20" rx="5" />
        <path className="bus-window" d="M -14 -19 h 8 v 7 h -8 z M -4 -19 h 8 v 7 h -8 z M 6 -19 h 8 v 7 h -8 z" />
        <circle className="bus-wheel" cx="-10" cy="-3" r="4" />
        <circle className="bus-wheel" cx="10" cy="-3" r="4" />
        {!still && <animateMotion dur="5s" repeatCount="indefinite" path={path} />}
      </g>

      {dropped && (
        <g transform={`translate(${from.x + 16} ${from.y - 8})`}>
          <g className="drop">
            <rect x="0" y="-9" width="18" height="18" rx="3" />
            <path d="M 9 -9 v 18" />
          </g>
        </g>
      )}
    </svg>
  );
}