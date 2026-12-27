import { Station } from "../api";
import { DIESEL, formatMiles, PETROL, Want, wayAcross } from "../utils/wants";

interface StationEntryProps {
  station: Station;
  want: Want;
  matches: boolean;
}

const Highlight = ({
  when,
  children,
}: {
  when: boolean;
  children: React.ReactNode;
}) =>
  when ? (
    <mark className="rounded bg-amber px-1 font-semibold text-on-amber">
      {children}
    </mark>
  ) : (
    <>{children}</>
  );

const Places = ({ places, want }: { places: string[]; want: Want }) =>
  places.map((place, index) => (
    <span key={place}>
      <Highlight when={place === want}>{place}</Highlight>
      {index < places.length - 1 && ", "}
    </span>
  ));

export const StationEntry = ({ station, want, matches }: StationEntryProps) => {
  const { name, miles, petrol, diesel, staffed, selfServe, acrossRoad } =
    station;

  return (
    <div className={matches ? "" : "text-soft"}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-2xl font-bold leading-tight">{name}</h2>
        <p className="text-lg tabular-nums">{formatMiles(miles)}</p>
      </div>

      {petrol || diesel ? (
        <p className="mt-1 flex flex-wrap gap-x-4 tabular-nums">
          {petrol && (
            <span>
              Petrol{" "}
              <Highlight when={matches && want === PETROL}>{petrol}p</Highlight>
            </span>
          )}
          {diesel && (
            <span>
              Diesel{" "}
              <Highlight when={matches && want === DIESEL}>{diesel}p</Highlight>
            </span>
          )}
        </p>
      ) : (
        <p className="mt-1 text-soft">No fuel prices</p>
      )}

      {staffed.length > 0 && (
        <p className="mt-3 leading-relaxed">
          <Places places={staffed} want={want} />
        </p>
      )}
      {acrossRoad.length > 0 && (
        <p className="mt-1 leading-relaxed">
          {wayAcross(station)}: <Places places={acrossRoad} want={want} />
        </p>
      )}
      {selfServe.length > 0 && (
        <p className="mt-1 text-sm leading-relaxed text-soft">
          Self-serve only: {selfServe.join(", ")}
        </p>
      )}
    </div>
  );
};
