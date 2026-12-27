import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fetchStations, Station } from "./api";
import { Bay, Road } from "./components/Road";
import { SetOff } from "./components/SetOff";
import { StationEntry } from "./components/StationEntry";
import { Motorway } from "./data/motorways";
import { MIN_DRIVE, prefersStillness, useDrive } from "./hooks/useDrive";
import { getLocationPair } from "./utils/location";
import {
  answer,
  availableWants,
  formatMiles,
  matchStations,
  Want,
} from "./utils/wants";

const GAP_PX_PER_MILE = 4;

const textButton =
  "font-semibold underline decoration-2 underline-offset-4 hover:decoration-amber disabled:opacity-60";

const scrollTo = (top: number) =>
  window.scrollTo({ top, behavior: prefersStillness() ? "auto" : "smooth" });

export default function App() {
  const [stations, setStations] = useState<Station[] | null>(null);
  // The motorway they chose to look along, or null if this is where they are.
  const [picked, setPicked] = useState<Motorway | null>(null);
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

  // On phones they may have scrolled down to pick a motorway, and the results
  // start at the top. Safari ignores short smooth scrolls to exactly 0.
  useEffect(() => {
    if (loading && !road.wide && window.scrollY > 1) scrollTo(1);
  }, [loading, road.wide]);

  const findServices = async (motorway: Motorway | null) => {
    setLoading(true);
    setError(null);
    setPicked(motorway);
    try {
      const search = async () =>
        fetchStations(motorway?.start ?? (await getLocationPair()));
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

  const choose = (from: Station[], option: Want) => {
    setWant(option);

    // On phones the filters are above the list, so stay with them when there's
    // nothing in particular to show.
    if (option === null && !road.wide) return;
    const [target] = matchStations(from, option);
    // The bays are where the services will be, even if they're still rolling in.
    const { top } = road.bays[target];
    scrollTo(
      // Beside the filters, stop where the first services were to begin with.
      road.wide ? top - road.bays[0].top : top - 96,
    );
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
    ? {
        headline: `${found[0].name} is next, in ${formatMiles(found[0].miles)}.`,
        detail: null,
      }
    : loading
      ? {
          headline: "Finding out what's ahead.",
          detail: picked
            ? `Joining the ${picked.name} at the ${picked.from} end.`
            : "If your browser asks, allow it to use your location.",
        }
      : stations
        ? {
            headline: "No services ahead that we can see.",
            detail: "You have to be moving for us to get your direction.",
          }
        : {
            headline: "What's at the next services? And the one after that?",
            detail: null,
          };

  const problem = error && (
    <p role="alert" className="mb-2 mt-4 max-w-[40ch] font-semibold">
      {error}
    </p>
  );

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

      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col pl-[128px] pr-5 wide:grid wide:grid-cols-[1fr_270px_1fr] wide:px-10">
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
            <>
              <p>
                {picked
                  ? `${picked.name}, from the ${picked.from} end`
                  : `On the ${found[0].motorway}`}
              </p>
              <div className="flex gap-5">
                {!picked && (
                  <button
                    className={textButton}
                    disabled={loading}
                    onClick={() => findServices(null)}
                  >
                    {loading ? "Updating" : "Update"}
                  </button>
                )}
                <button className={textButton} onClick={startOver}>
                  Start over
                </button>
              </div>
            </>
          )}

          {/* Until there are results, the headline is centred on the buttons across
              the road. The car lines up with the top of this box, not the text. */}
          <div
            data-car
            className={`mt-14 ${found ? "wide:mt-[calc(14vh-1.75rem)]" : "wide:mt-[14vh] wide:flex wide:min-h-[calc(40vh+11.25rem)] wide:flex-col wide:justify-center"}`}
            aria-live="polite"
          >
            <h1
              className={`text-balance text-[2rem] font-extrabold leading-[1.08] tracking-tight ${found ? "wide:text-[2.5rem]" : "wide:text-[3.25rem]"}`}
            >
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
                  onClick={() => choose(found, option)}
                  className="rounded-full px-3.5 py-1.5 text-base font-medium ring-2 ring-inset ring-faint transition-colors hover:ring-ink aria-pressed:bg-amber aria-pressed:text-on-amber aria-pressed:ring-amber"
                >
                  {option ?? "Anything"}
                </button>
              ))}
            </div>
          )}
          {found && (
            // Room for the longest answer, so the list below stays put on phones.
            <div
              aria-live="polite"
              className="mt-5 min-h-[5.25rem] wide:min-h-0"
            >
              {want && (
                <p
                  key={want}
                  className="answer text-xl font-bold leading-snug wide:text-2xl"
                >
                  {answer(found[matches[0]], want)}
                </p>
              )}
            </div>
          )}
        </header>

        <main className="scenery flex grow flex-col pb-6 wide:col-start-3 wide:min-h-dvh wide:pt-[calc(14vh+6rem)]">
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
            <SetOff
              loading={loading}
              onLocate={() => findServices(null)}
              onPick={findServices}
            >
              {problem}
            </SetOff>
          )}

          {found && problem}

          <footer
            className={`mt-auto text-sm leading-relaxed text-soft ${found ? "pt-32" : "pt-6 wide:pt-2"}`}
          >
            <p>Don't use if you are driving please!</p>
            <p>
              Made by{" "}
              <a className="underline" href="https://evanmadurai.co.uk">
                Evan Madurai
              </a>{" "}
              with data from{" "}
              <a className="underline" href="https://motorwayservices.uk/">
                Motorway Services Online
              </a>{" "}
              and{" "}
              <a
                className="underline"
                href="https://www.gov.uk/government/collections/fuel-finder"
              >
                GOV.UK Fuel Finder
              </a>
              .
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
