import { RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * home: the car drives down the page, round and round.
 * driving: the camera follows the car, so the road and scenery rush past it.
 * parked: at the results, with everything still.
 */
export type Phase = "home" | "driving" | "parked";

const CRUISE = 110; // px/s, the car on the home screen
// px/s, the road while driving. Much faster and the lane dashes, 36px apart,
// move over half a gap per frame and look like they're going backwards.
const MOTORWAY = 800;
const MAX_ARRIVAL = 640; // px of road to slow down over

/** Shortest drive worth animating, in ms. */
export const MIN_DRIVE = 900;

export const prefersStillness = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Moves the car, road and scenery by setting CSS variables on the page, so
 * React doesn't render every frame. index.css says what each one moves.
 * Returns whether we've come to a stop.
 */
export const useDrive = (
  page: RefObject<HTMLElement>,
  phase: Phase,
  carY: number,
) => {
  const [stopped, setStopped] = useState(true);
  const motion = useRef({
    speed: 0,
    road: 0,
    scenery: 0,
    car: 0, // offset from carY
    carY: 0,
    contentTop: 0,
    arrival: null as null | { distance: number; elapsed: number },
  });

  // The headline changing can nudge the car's resting place. Ease over to it.
  useLayoutEffect(() => {
    const m = motion.current;
    if (m.car !== 0) m.car += m.carY - carY;
    m.carY = carY;
    page.current!.style.setProperty("--car", `${m.car}px`);
  }, [page, carY]);

  useLayoutEffect(() => {
    if (phase !== "driving" || prefersStillness()) return;
    const m = motion.current;
    const root = page.current!;
    m.arrival = null;
    // On phones a shorter headline lifts everything below it. Set off from
    // where things were, so they don't jump.
    m.scenery = m.contentTop - root.querySelector("main")!.offsetTop;
    root.style.setProperty("--scenery", `${m.scenery}px`);
    setStopped(false);

    // Runs when the drive ends, with the new content already in place: put it
    // just out of sight down the road, ready to roll in.
    return () => {
      m.arrival = { distance: MAX_ARRIVAL, elapsed: 0 };
      m.scenery = MAX_ARRIVAL;
      root.style.setProperty("--scenery", `${MAX_ARRIVAL}px`);
      root.style.setProperty("--fade", "0");
      root.style.setProperty("--fade-road", "0");
    };
  }, [page, phase]);

  useLayoutEffect(() => {
    motion.current.contentTop = page.current!.querySelector("main")!.offsetTop;
  });

  useEffect(() => {
    if (prefersStillness()) return;
    const m = motion.current;
    const root = page.current!;
    let frame = 0;
    let last = performance.now();

    const draw = (fade: number, fadeRoad: number) => {
      root.style.setProperty("--road", `${m.road % 36}`);
      root.style.setProperty("--scenery", `${m.scenery}px`);
      root.style.setProperty("--car", `${m.car}px`);
      root.style.setProperty("--fade", `${fade}`);
      root.style.setProperty("--shown", fade > 0 ? "visible" : "hidden");
      root.style.setProperty("--fade-road", `${fadeRoad}`);
    };

    // The camera catches up with the car, but the car always keeps moving
    // forwards along the road, so it can't drop back faster than the road does.
    const followCar = (rate: number, dt: number, roadMoved: number) => {
      const step = m.car * (1 - Math.exp(-rate * dt));
      m.car -= Math.min(step, roadMoved * 0.85);
    };

    const step = (now: number) => {
      // A background tab can leave a long gap between frames.
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const ease = (rate: number) => 1 - Math.exp(-rate * dt);

      if (phase === "driving") {
        m.speed += (MOTORWAY - m.speed) * ease(5);
        m.road += m.speed * dt;
        m.scenery -= m.speed * dt;
        followCar(4, dt, m.speed * dt);
        // On phones the buttons would run into the headline, so go early.
        draw(1 + m.scenery / 90, 1 + (m.scenery + 160) / 300);
      } else if (m.arrival) {
        const { distance } = m.arrival;
        const duration = (2 * distance) / MOTORWAY; // brakes from full speed
        m.arrival.elapsed += dt;
        const progress = Math.min(m.arrival.elapsed / duration, 1);
        const scenery = distance * (1 - progress) ** 2;
        followCar(6, dt, m.scenery - scenery);
        m.road += m.scenery - scenery;
        m.scenery = scenery;
        if (progress === 1) {
          m.arrival = null;
          m.speed = 0;
          if (phase === "parked") m.car = 0;
          setStopped(true);
        }
        draw(progress * 4, progress * 4);
      } else if (phase === "home") {
        m.speed += (CRUISE - m.speed) * ease(2);
        m.car += m.speed * dt;
        const bottom = Math.min(root.clientHeight, window.innerHeight);
        if (m.carY + m.car > bottom + 30) m.car = -m.carY - 30;
        draw(1, 1);
      } else {
        m.speed = 0;
        m.car = 0;
        draw(1, 1);
        return;
      }
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [page, phase]);

  return stopped;
};
