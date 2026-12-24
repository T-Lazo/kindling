/** The clearing around the fire: layered pines, a moon, a tent and two seats. Drawn once, on the server. */

type Point = [number, number];

/** Seeded, so the server and the browser draw the same trees. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

function pine(x: number, base: number, height: number, width: number, tiers: number): string {
  const trunk = height * 0.05;
  const step = (height - trunk) / tiers;
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i < tiers; i++) {
    const y = base - trunk - step * i;
    const half = (width / 2) * (1 - i / tiers) ** 0.85 + 2;
    left.push([x - half, y + step * 0.12], [x - half * 0.4, y - step * 0.55]);
    right.unshift([x + half * 0.4, y - step * 0.55], [x + half, y + step * 0.12]);
  }
  const outline: Point[] = [...left, [x, base - height], ...right];
  return `M${outline.map(([px, py]) => `${round(px)} ${round(py)}`).join("L")}Z`;
}

function treeline(seed: number, from: number, to: number, gap: number, base: number, min: number, max: number) {
  const random = seeded(seed);
  let path = "";
  for (let x = from; x <= to; x += gap * (0.6 + random() * 0.8)) {
    const height = min + random() * (max - min);
    path += pine(x, base + random() * 14, height, height * (0.3 + random() * 0.1), 6 + Math.round(height / 90));
  }
  return path;
}

const FAR = treeline(11, -20, 1620, 34, 690, 90, 210);
const MIDDLE = treeline(29, -40, 1640, 74, 745, 170, 330);
const NEAR = treeline(7, -60, 250, 96, 900, 420, 720) + treeline(43, 1370, 1660, 92, 900, 430, 740);

const random = seeded(97);
/** Kept out of the two side columns, where text sits on the sky. */
const STARS = Array.from({ length: 130 }, () => ({
  x: round(random() * 1600),
  y: round(random() ** 1.3 * 440),
  r: round(0.6 + random() * 1.1),
  light: round(0.2 + random() * 0.6),
})).filter((s) => s.y < 64 || (s.x > 440 && s.x < 1140));

function Seat({ x, flip }: { x: number; flip?: boolean }) {
  const frame = "M0 0 14 46M8 45 52 41M12 46 48 78M50 41 10 78M5 25 46 22M46 22 50 41";
  return (
    <g transform={`translate(${x} 772) scale(${flip ? -1.15 : 1.15} 1.15)`} fill="none" strokeLinecap="round">
      <path d={frame} stroke="#0a1110" strokeWidth="6" />
      <path d="M1 0 15 45 51 40M6 24 46 21" stroke="#c87a3a" strokeOpacity="0.55" strokeWidth="1.6" />
    </g>
  );
}

/** Sits in the empty middle of the header, whatever the shape of the screen. */
const Moon = () => (
  <svg
    viewBox="0 0 24 24"
    className="absolute top-2.5 left-[calc(50%+56px)] size-9 lg:top-3.5 lg:left-[calc(50%+96px)] lg:size-11"
  >
    <path d="M20.98 12.49a9 9 0 1 1-9.47-9.47c.4-.03.62.46.4.8a6 6 0 0 0 8.27 8.27c.34-.22.82 0 .8.4" fill="#efe4cd" />
  </svg>
);

export function Forest() {
  return (
    <div aria-hidden className="absolute inset-0">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#0a1213" />
            <stop offset="0.8" stopColor="#1a2b2a" />
          </linearGradient>
          <linearGradient id="tent" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#8a5227" />
            <stop offset="1" stopColor="#d98b45" />
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#sky)" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f5ebdc" opacity={s.light} />
        ))}
        <path d={FAR} fill="#1d2f2c" />
        <path d="M-10 680H1610V900H-10Z" fill="#1d2f2c" />
        <path d={MIDDLE} fill="#152421" />
        <path d="M-10 742Q800 712 1610 742V900H-10Z" fill="#152421" />
        <g>
          <path d="M1130 800 1228 652 1326 800Z" fill="#24352f" />
          <path d="M1228 652 1326 800H1372L1268 660Z" fill="#1a2824" />
          <path d="M1196 800 1228 684 1260 800Z" fill="url(#tent)" />
          <path d="M1228 684V800" stroke="#5f3819" strokeWidth="1.5" />
          <path d="M1228 652 1108 806M1268 660 1398 806" stroke="#0e1816" strokeWidth="2" />
        </g>
        <path d="M-10 800Q800 770 1610 800V900H-10Z" fill="#101b19" />
        {/* On a phone the edges of the screen would cut these in half. */}
        <g className="max-sm:hidden">
          <Seat x={556} />
          <Seat x={1044} flip />
        </g>
        <path d={NEAR} fill="#090f0e" />
      </svg>
      <Moon />
    </div>
  );
}
