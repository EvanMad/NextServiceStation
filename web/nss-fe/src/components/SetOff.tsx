import { ReactNode, useState } from "react";
import { Motorway, MOTORWAYS } from "../data/motorways";

interface Props {
  loading: boolean;
  onLocate: () => void;
  onPick: (motorway: Motorway) => void;
  /** Anything to say about the last attempt. */
  children?: ReactNode;
}

const sign =
  "bg-sign text-white transition-[filter,transform] enabled:hover:brightness-110 enabled:active:translate-y-px";

/** The two ways in: a motorway sign to press, or a motorway to pick. */
export const SetOff = ({ loading, onLocate, onPick, children }: Props) => {
  const [picking, setPicking] = useState(false);

  return (
    // On phones the gap shrinks to keep the footer on the screen. Everything else
    // is about 33rem tall.
    <div className="mt-[clamp(1.75rem,calc(100svh-33rem),6rem)] wide:mt-[calc(20vh-1.85rem)]">
      {/* Only this much gets a slip road, so opening the list doesn't stretch it. */}
      <div data-bay className="flex flex-col items-start gap-5 py-3">
        <button
          className={`${sign} w-full max-w-[24rem] rounded-xl p-1.5 text-left`}
          disabled={loading}
          onClick={onLocate}
        >
          {/* Real signs have their white border set in from the edge. */}
          <span className="flex items-center justify-between gap-2 rounded-lg border-2 border-white px-3 py-4 wide:gap-3 wide:px-4">
            <span>
              <span className="block text-2xl font-bold leading-tight wide:text-[1.75rem]">
                {loading ? "Finding services" : "Find my next services"}
              </span>
              <span className="mt-1 block text-base">Uses your location</span>
            </span>
            <svg
              viewBox="0 0 24 24"
              className="w-7 shrink-0 wide:w-9"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M21.4 2.6 2.9 10.3a.7.7 0 0 0 .1 1.3l7.6 1.8 1.8 7.6c.2.6 1 .7 1.3.1z" />
            </svg>
          </span>
        </button>

        <button
          className="ml-2.5 flex items-center gap-2 font-semibold underline decoration-2 underline-offset-4 hover:decoration-amber disabled:opacity-60 wide:ml-3"
          aria-expanded={picking}
          aria-controls="motorways"
          disabled={loading}
          onClick={() => setPicking(!picking)}
        >
          Or pick a motorway
          <svg
            viewBox="0 0 12 8"
            className={`w-3 transition-transform motion-reduce:transition-none ${picking ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m1.5 1.5 4.5 5 4.5-5" />
          </svg>
        </button>
      </div>

      <div className="ml-2.5 wide:ml-3">{children}</div>

      {/* On phones a grid row animates open to the height of the list. Wide
          screens have room to keep its space, so nothing below has to move. */}
      <div
        id="motorways"
        className={`ml-2.5 grid transition-[grid-template-rows,clip-path,opacity,visibility] duration-300 ease-out motion-reduce:transition-none wide:ml-3 ${picking ? "grid-rows-[1fr] wide:[clip-path:inset(0_-0.5rem)]" : "invisible grid-rows-[0fr] opacity-0 wide:grid-rows-[1fr] wide:[clip-path:inset(0_-0.5rem_100%)]"}`}
      >
        {/* Clips the list as it opens, with room to spare for focus outlines. */}
        <div className="-mx-2 min-h-0 overflow-hidden">
          <ul className="flex max-w-[25rem] flex-wrap gap-2 p-2 wide:gap-1.5">
            {MOTORWAYS.map((motorway) => (
              <li key={motorway.name}>
                <button
                  className={`${sign} min-w-[3.5rem] rounded-md px-2.5 py-1.5 text-base font-bold wide:py-1`}
                  disabled={loading}
                  onClick={() => onPick(motorway)}
                >
                  {motorway.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
