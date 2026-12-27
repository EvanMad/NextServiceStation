/**
 * The road, seen from above. You drive down the page, so your left, where the
 * slip roads are, is on the right of the screen.
 */

export interface Bay {
  top: number;
  bottom: number;
}

interface RoadProps {
  bays: Bay[];
  carY: number;
  /** Which bay to draw the route into. */
  routeTo: number | null;
  /** Restarts the route animation when it changes. */
  routeKey: string;
  scale: number;
}

const CARRIAGEWAY = 60;
const OURS = 70; // x where our side starts, after the central reservation
const LANES = [17, 34]; // lane lines, measured in from the reservation
const SHOULDER = 51;
const LEFT_LANE = OURS + 42.5;
const EDGE = OURS + CARRIAGEWAY;
const BAY = EDGE + 21;
const RAMP = 60; // how much road a slip road needs to leave or rejoin

const Paint = ({ x, dashed }: { x: number; dashed?: boolean }) => (
  <line
    x1={x}
    x2={x}
    y1="0"
    y2="100%"
    stroke="var(--paint)"
    strokeWidth={1.5}
    strokeDasharray={dashed ? "12 24" : undefined}
    className={dashed ? "lane" : undefined}
  />
);

/** Cat's eyes, midway between the painted dashes. Only shown at night. */
const Studs = ({ x, color }: { x: number; color: string }) => (
  <line
    x1={x}
    x2={x}
    y1="24"
    y2="100%"
    stroke={color}
    strokeWidth={3.5}
    strokeLinecap="round"
    strokeDasharray="0.01 35.99"
    className="lane studs"
  />
);

export const Road = ({ bays, carY, routeTo, routeKey, scale }: RoadProps) => {
  const x = (value: number) => value * scale;
  const ramp = RAMP * scale;

  // Distance in from the central reservation. The carriageways are mirrored.
  const across = (start: number, distance: number) =>
    x(start === OURS ? start + distance : CARRIAGEWAY - distance);

  const leave = (from: number, to: number, y: number) =>
    `C ${x(from)} ${y - ramp / 2}, ${x(to)} ${y - ramp / 2}, ${x(to)} ${y}`;

  const slipRoad = ({ top, bottom }: Bay, offset = 0) => {
    const road = EDGE - 9 + offset;
    const bay = BAY + offset;
    return [
      `M ${x(road)} ${top - ramp}`,
      leave(road, bay, top),
      `L ${x(bay)} ${bottom}`,
      `C ${x(bay)} ${bottom + ramp / 2}, ${x(road)} ${bottom + ramp / 2}, ${x(road)} ${bottom + ramp}`,
    ].join(" ");
  };

  const target = routeTo === null ? undefined : bays[routeTo];
  const parkedAt = target
    ? Math.min(target.top + 14 * scale, target.bottom)
    : 0;

  return (
    <svg
      aria-hidden="true"
      width={x(BAY + 10)}
      height="100%"
      className="block overflow-visible"
    >
      {bays.map((bay) => (
        <path
          key={bay.top}
          d={slipRoad(bay)}
          fill="none"
          stroke="var(--tarmac)"
          strokeWidth={x(18)}
          className="slip"
        />
      ))}

      {[0, OURS].map((start) => (
        <g key={start}>
          <rect
            x={x(start)}
            width={x(CARRIAGEWAY)}
            height="100%"
            fill="var(--tarmac)"
          />
          {LANES.map((lane) => (
            <g key={lane}>
              <Paint x={across(start, lane)} dashed />
              <Studs x={across(start, lane)} color="#fff" />
            </g>
          ))}
          <Paint x={across(start, SHOULDER)} />
          <Studs x={across(start, SHOULDER)} color="#ff4b3e" />
          <Studs x={across(start, 2)} color="var(--amber)" />
        </g>
      ))}

      {bays.map((bay) => (
        <path
          key={bay.top}
          d={slipRoad(bay, 6.5)}
          fill="none"
          stroke="#43d17c"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="0.01 17.99"
          className="slip studs"
        />
      ))}

      {target && (
        <g key={routeKey}>
          <path
            d={[
              `M ${x(LEFT_LANE)} ${carY}`,
              `L ${x(LEFT_LANE)} ${target.top - ramp}`,
              leave(LEFT_LANE, BAY, target.top),
              `L ${x(BAY)} ${parkedAt}`,
            ].join(" ")}
            pathLength={1}
            fill="none"
            stroke="var(--amber)"
            strokeWidth={x(5)}
            strokeLinecap="round"
            className="route"
          />
        </g>
      )}

      <g className="car">
        <g transform={`translate(${x(LEFT_LANE)} ${carY}) scale(${scale})`}>
          <rect x="-6" y="-11" width="12" height="22" rx="4" fill="#fff" />
          <rect x="-4.5" y="1" width="9" height="5" rx="1.5" fill="#14301f" />
          <rect x="-4" y="-8.5" width="8" height="3" rx="1" fill="#14301f" />
        </g>
      </g>
    </svg>
  );
};
