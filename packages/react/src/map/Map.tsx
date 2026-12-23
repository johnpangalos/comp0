import type { ReactNode } from "react";
import { useControllableState } from "@comp0/core";
import { useWarnOnce } from "../internal/dev.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { type MapBounds, type MapView, mapBounds, mapView, sameView } from "./map-model.js";
import { MapContext } from "./map-shared.js";

export type MapProps<T extends string = string> = RootProps<{
  children?: ReactNode;
  /** Geographic extent of the layer, in degrees. */
  bounds?: MapBounds | undefined;
  value?: T | "" | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  onChange?: ((value: T | "") => void) | undefined;
  view?: MapView | undefined;
  /** The initial view and the destination of Home and reset. */
  defaultView?: MapView | undefined;
  onViewChange?: ((view: MapView) => void) | undefined;
}>;

export function Map<T extends string = string>({
  as,
  children,
  bounds: extent,
  value,
  defaultValue = "",
  onChange,
  view: controlledView,
  defaultView,
  onViewChange,
  ...props
}: MapProps<T>) {
  const warn = useWarnOnce();
  const bounds = mapBounds(warn, extent);
  const home = mapView(warn, bounds, defaultView);
  const [selected, select] = useControllableState<string>({
    value,
    defaultValue,
    onChange: onChange as ((value: string) => void) | undefined,
  });
  const [current, setView] = useControllableState({
    value: controlledView,
    defaultValue: home,
    onChange: onViewChange,
  });
  const view = mapView(warn, bounds, current);
  const changeView = (next: MapView) => {
    if (!sameView(view, next)) setView(next);
  };
  const Root = rootElement(as);
  return (
    <MapContext value={{ bounds, home, view, changeView, selected, select }}>
      <Root data-comp0="map" {...props}>
        {children}
      </Root>
    </MapContext>
  );
}
