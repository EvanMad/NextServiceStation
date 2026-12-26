import { useLayoutEffect, useRef, useState } from "react";
import { fetchStations, Station } from "./api";
import { Bay, Road } from "./components/Road";
import { StationEntry } from "./components/StationEntry";
import { MIN_DRIVE, prefersStillness, useDrive } from "./hooks/useDrive";
import { Location } from "./types/location";
import { getLocationPair } from "./utils/location";
import { answer, availableWants, matchStations, Want } from "./utils/wants";

// The API swaps in these same coordinates for demo mode: M1 southbound, just
// past Woolley Edge.
const DEMO_LOCATIONS: [Location, Location] = [
  { latitude: 53.616683, longitude: -1.551628 },
  { latitude: 53.616568, longitude: -1.551672 },
];

const GAP_PX_PER_MILE = 4;

const primaryButton =
  "rounded-full bg-ink px-6 py-3 text-lg font-semibold text-verge transition-opacity hover:opacity-85 disabled:opacity-60";
const textButton =
  "font-semibold underline decoration-2 underline-offset-4 hover:decoration-amber disabled:opacity-60";

export default function App() {
  const [stations, setStations] = useState<Station[] | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [want, setWant] = useState<Want>(null);

  const page = useRef<HTMLDivElement>(null);
  const [road, setRoad] = useState({ bays: [] as Bay[], carY: 0, wide: false });

  // Slip roads line up with whatever is marked data-bay, at any screen size.
  useLayoutEffect(() => {
    const root = page.current!;
    const measure = () => {
      // Measured against <main>, as useDrive may be moving the two together.
      const main = root.querySelector("main")!;
      const shift = main.offsetTop - main.getBoundingClientRect().top;
      const bounds = (element: Element): Bay => {
        const box = element.getBoundingClientRect();
        return { top: box.top + shift, bottom: box.bottom + shift };
      };
      setRoad({
        bays: [...root.querySelectorAll("[data-bay]")].map(bounds),
        // offsetTop ignores scrolling, so the car stays put on the road while
        // the headline it lines up with sticks to the screen.
        carY: root.querySelector<HTMLElement>("[data-car]")!.offsetTop + 20,
        wide: window.matchMedia("(min-width: 900px)").matches,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    root
      .querySelectorAll("[data-bay], [data-car]")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [stations, error, loading]);

  const findServices = async (demo: boolean) => {
    setLoading(true);
    setError(null);
    setDemoMode(demo);
    try {
      const search = async () =>
        fetchStations(demo ? DEMO_LOCATIONS : await getLocationPair(), demo);
      const searching = search();
      const drive = new Promise((resolve) =>
        setTimeout(resolve, prefersStillness() ? 0 : MIN_DRIVE),
      );
      await Promise.allSettled([searching, drive]);
      const found = await searching;
      setStations(found);
      // Keep the choice on refresh, unless we've driven past the last one.
      setWant((current) =>
        current && availableWants(found).includes(current) ? current : null,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const startOver = () => {
    setStations(null);
    setWant(null);
    setError(null);
  };

  const found = stations && stations.length > 0 ? stations : null;
  const matches = found ? matchStations(found, want) : [];
  const stopped = useDrive(
    page,
    loading ? "driving" : found ? "parked" : "home",
    road.carY,
  );
  const { headline, detail } = found
    ? answer(found, want, matches[0])
    : loading
      ? {
          headline: "Finding out what's ahead.",
          detail: demoMode
            ? "Heading south on the M1, just past Woolley Edge."
            : "If your browser asks, allow it to use your location.",
        }
      : stations
        ? {
            headline: "No services ahead that we can see.",
            detail:
              "This works while you're moving along a motorway, so we can tell which way you're heading. Try again once you're on your way.",
          }
        : {
            headline: "What's at the next services? And the one after that?",
            detail: null,
          };

  return (
    <div
      ref={page}
      className="relative min-h-dvh overflow-clip font-sans text-base wide:text-lg"
    >
      <div className="absolute inset-y-0 -left-[46px] wide:left-[calc(50%-135px)]">
        <Road
          bays={road.bays}
          carY={road.carY}
          routeTo={found && stopped ? matches[0] : null}
          routeKey={`${want}-${matches[0]}`}
          scale={road.wide ? 1.4 : 1}
        />
      </div>

      <div className="relative mx-auto min-h-dvh max-w-6xl pl-[128px] pr-5 wide:grid wide:grid-cols-[1fr_270px_1fr] wide:px-10">
        <header className="pt-6 wide:sticky wide:top-0 wide:-ml-2 wide:h-dvh wide:overflow-y-auto wide:pb-6 wide:pl-2 wide:pr-14 wide:pt-10">
          <p className="font-bold">
            <a
              href="/"
              className="decoration-amber decoration-2 underline-offset-4 hover:underline"
            >
              NextServiceStation
            </a>
          </p>
          {found && (
            <p>
              {demoMode ? "Demo on the " : "On the "}
              {found[0].motorway}
            </p>
          )}

          {/* Until there are results, the headline is centred on the buttons across
              the road. The car lines up with the top of this box, not the text. */}
          <div
            data-car
            className={`mt-14 wide:mt-[14vh] ${found ? "" : "wide:flex wide:min-h-[calc(40vh+11.25rem)] wide:flex-col wide:justify-center"}`}
            aria-live="polite"
          >
            <h1 className="text-balance text-[2rem] font-extrabold leading-[1.08] tracking-tight wide:text-[3.25rem]">
              {headline}
            </h1>
            {detail && <p className="mt-4 max-w-[42ch]">{detail}</p>}
          </div>

          {found && (
            <div
              role="group"
              aria-label="What are you stopping for?"
              className="mt-6 flex flex-wrap gap-2"
            >
              {[null, ...availableWants(found)].map((option) => (
                <button
                  key={option}
                  aria-pressed={want === option}
                  onClick={() => setWant(option)}
                  className="rounded-full px-3.5 py-1.5 text-base font-medium ring-2 ring-inset ring-faint transition-colors hover:ring-ink aria-pressed:bg-amber aria-pressed:text-on-amber aria-pressed:ring-amber"
                >
                  {option ?? "Anything"}
                </button>
              ))}
            </div>
          )}
          {found && (
            <div className="mt-6 flex gap-6">
              <button
                className={textButton}
                disabled={loading}
                onClick={() => findServices(demoMode)}
              >
                {loading ? "Updating" : "Update"}
              </button>
              <button className={textButton} onClick={startOver}>
                Start over
              </button>
            </div>
          )}
        </header>

        <main className="scenery flex flex-col pb-8 wide:col-start-3 wide:min-h-dvh wide:pt-[calc(14vh+6rem)]">
          {found ? (
            <ol>
              {found.map((station, index) => {
                const before = found[index - 1];
                const gap = before ? station.miles - before.miles : 0;
                return (
                  <li
                    key={station.name}
                    data-bay
                    style={{
                      marginTop: `calc(var(--min-gap) + ${gap * GAP_PX_PER_MILE}px)`,
                    }}
                  >
                    <StationEntry
                      station={station}
                      want={want}
                      matches={matches.includes(index)}
                    />
                  </li>
                );
              })}
            </ol>
          ) : (
            <div
              data-bay
              className="mt-24 flex flex-col items-start gap-5 py-3 wide:mt-[20vh]"
            >
              <button
                className={primaryButton}
                disabled={loading}
                onClick={() => findServices(false)}
              >
                {loading ? "Finding services" : "Use my location"}
              </button>
              <button
                className={textButton}
                disabled={loading}
                onClick={() => findServices(true)}
              >
                Try a demo on the M1
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-6 max-w-[40ch] font-semibold">
              {error}
            </p>
          )}

          <footer className="mt-auto pt-32 text-sm leading-relaxed text-soft">
            <p>Don't use if you are driving please!</p>
            <p>
              Made by{" "}
              <a className="underline" href="https://evanmadurai.co.uk">
                Evan Madurai
              </a>{" "}
              with data from{" "}
              <a className="underline" href="https://motorwayservices.uk/">
                Motorway Services Online
              </a>
              .
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
