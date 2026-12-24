import { useId, useState } from "react";
import {
  Button,
  Map,
  MapControl,
  MapLayer,
  MapMarker,
  MapViewport,
  Status,
  type MapAction,
} from "@comp0/react";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BuildingLibraryIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  SunIcon,
  ViewfinderCircleIcon,
} from "@heroicons/react/16/solid";

// The illustrated harbour is fictional. Its north-up artwork spans these bounds.
const bounds = { west: -4.8, east: -4.7, north: 50.064, south: 50 };
const home = { latitude: 50.032, longitude: -4.75, zoom: 1.35 };
const places = [
  {
    id: "museum",
    name: "Maritime Museum",
    detail: "8 Harbour Road",
    latitude: 50.0327,
    longitude: -4.7714,
    Icon: BuildingLibraryIcon,
  },
  {
    id: "park",
    name: "East Park",
    detail: "Garden entrance",
    latitude: 50.047,
    longitude: -4.744,
    Icon: SunIcon,
  },
  {
    id: "pier",
    name: "Ferry terminal",
    detail: "Pier 2, Quay Street",
    latitude: 50.0185,
    longitude: -4.744,
    Icon: MapPinIcon,
  },
];
const controls = [
  ["west", "Pan west", ArrowLeftIcon],
  ["north", "Pan north", ArrowUpIcon],
  ["south", "Pan south", ArrowDownIcon],
  ["east", "Pan east", ArrowRightIcon],
  ["zoom-out", "Zoom out", MinusIcon],
  ["zoom-in", "Zoom in", PlusIcon],
  ["reset", "Reset view", ViewfinderCircleIcon],
] as const satisfies readonly (readonly [MapAction, string, typeof ArrowUpIcon])[];

export function Example() {
  const hint = useId();
  const [value, setValue] = useState("museum");
  const [view, setView] = useState(home);
  const selected = places.find((place) => place.id === value);
  return (
    <Map
      as="div"
      className="grid w-full max-w-2xl grid-cols-1 gap-3 text-sm text-zinc-950 dark:text-zinc-50"
      bounds={bounds}
      defaultView={home}
      view={view}
      onViewChange={setView}
      value={value}
      onChange={setValue}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-semibold">Harbour guide</strong>
        <Status as="span" className="font-mono text-xs text-zinc-600 dark:text-zinc-300">
          Zoom {Math.round(view.zoom * 100)}%
        </Status>
      </div>
      <MapViewport
        aria-label="Harbour map"
        aria-describedby={hint}
        className="aspect-[1000/640] w-full cursor-grab rounded-xl bg-sky-100 outline-offset-2 ring-1 ring-black/10 data-dragging:cursor-grabbing"
      >
        <MapLayer>
          <img className="size-full" draggable={false} src="/harbour-map.svg" alt="" />
        </MapLayer>
        {places.map(({ id, name, latitude, longitude, Icon }) => (
          <MapMarker
            key={id}
            value={id}
            aria-label={name}
            latitude={latitude}
            longitude={longitude}
            className="grid size-9 cursor-pointer place-items-center rounded-full border-2 border-white bg-white text-zinc-900 shadow-md outline-offset-2 hover:bg-zinc-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-zinc-950 data-selected:bg-teal-700 data-selected:text-white data-selected:ring-4 data-selected:ring-teal-700/25 sm:size-11"
          >
            <Icon aria-hidden="true" className="size-5" />
          </MapMarker>
        ))}
      </MapViewport>
      <div className="flex flex-wrap justify-center gap-1">
        {controls.map(([action, label, Icon]) => (
          <MapControl
            key={action}
            aria-label={label}
            title={label}
            action={action}
            className="grid size-8 place-items-center rounded-lg border border-zinc-200 shadow-xs hover:bg-zinc-100 aria-disabled:opacity-40 sm:size-9 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            <Icon aria-hidden="true" className="size-4" />
          </MapControl>
        ))}
      </div>
      <p className="text-center text-xs text-zinc-600 dark:text-zinc-300" id={hint}>
        Drag or use arrow keys to pan. Use + and − to zoom, Home to reset.
      </p>
      <Status className="sr-only">{selected?.name ?? "No place selected"}</Status>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="All places">
        {places.map(({ id, name, detail, Icon, latitude, longitude }) => (
          <li key={id}>
            <Button
              className="flex h-full w-full items-center gap-2 rounded-xl border border-zinc-200 p-3 text-left hover:bg-zinc-50 aria-[current=location]:border-teal-700 aria-[current=location]:bg-teal-50 sm:flex-col sm:items-start dark:border-zinc-700 dark:hover:bg-zinc-900 dark:aria-[current=location]:border-teal-400 dark:aria-[current=location]:bg-teal-950"
              aria-current={id === value ? "location" : undefined}
              onClick={() => {
                setValue(id);
                setView({ latitude, longitude, zoom: 2.5 });
              }}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className="grid min-w-0 gap-0.5 wrap-anywhere">
                <span className="font-medium">{name}</span>
                <span className="text-xs text-zinc-600 dark:text-zinc-300">{detail}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </Map>
  );
}
