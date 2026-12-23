import { dataAttr } from "@comp0/core";
import { Button, type ButtonProps } from "../button/Button.js";
import { useWarnOnce } from "../internal/dev.js";
import { move, project, sameView, type MapAction, type MapPoint } from "./map-model.js";
import { useMapContext } from "./map-shared.js";

export type MapMarkerProps = Omit<ButtonProps, "value"> & MapPoint & { value: string };

/** A fixed-size toggle button projected over the layer. */
export function MapMarker({
  value,
  longitude,
  latitude,
  onClick,
  style,
  ...props
}: MapMarkerProps) {
  const { bounds, view, selected, select } = useMapContext("MapMarker");
  const warn = useWarnOnce();
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    Math.abs(longitude) > 180 ||
    Math.abs(latitude) > 90
  ) {
    warn(
      "MapMarker:" + value,
      `MapMarker "${value}" requires valid longitude and latitude in degrees. Skipping it.`,
    );
    return null;
  }
  const { x, y } = project(bounds, view, { longitude, latitude });
  if (x < 0 || x > 1 || y < 0 || y > 1) return null;
  const pressed = selected === value;
  return (
    <Button
      data-comp0="map-marker"
      {...props}
      value={value}
      data-value={value}
      aria-pressed={pressed}
      data-selected={dataAttr(pressed)}
      style={{
        position: "absolute",
        left: x * 100 + "%",
        top: y * 100 + "%",
        translate: "-50% -50%",
        ...style,
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) select(pressed ? "" : value);
      }}
    />
  );
}

export type MapControlProps = ButtonProps & { action: MapAction };

/** Pan and zoom without dragging. Keep focus when a control reaches a limit. */
export function MapControl({ action, onClick, ...props }: MapControlProps) {
  const { bounds, view, home, changeView } = useMapContext("MapControl");
  const warn = useWarnOnce();
  const next = move(bounds, view, home, action, warn);
  const limited = sameView(next, view);
  return (
    <Button
      data-comp0="map-control"
      {...props}
      aria-disabled={limited || undefined}
      onClick={(event) => {
        if (limited) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (!event.defaultPrevented) changeView(next);
      }}
    />
  );
}
