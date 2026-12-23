import { component, p, prop } from "../define.js";
import button from "./button.js";

const snippet =
  '<Map\n  bounds={{ west: -5, east: -4, south: 50, north: 51 }}\n  defaultView={{ longitude: -4.5, latitude: 50.5, zoom: 2 }}\n>\n  <MapViewport aria-label="Harbour map" style={{ aspectRatio: "3 / 2" }}>\n    <MapLayer>\n      <img src="/harbour.svg" alt="" width="100%" height="100%" />\n    </MapLayer>\n    <MapMarker value="pier" longitude={-4.45} latitude={50.54}>\n      Pier\n    </MapMarker>\n  </MapViewport>\n  <MapControl action="west">Pan west</MapControl>\n  <MapControl action="north">Pan north</MapControl>\n  <MapControl action="south">Pan south</MapControl>\n  <MapControl action="east">Pan east</MapControl>\n  <MapControl action="zoom-in">Zoom in</MapControl>\n  <MapControl action="zoom-out">Zoom out</MapControl>\n  <MapControl action="reset">Reset</MapControl>\n</Map>;';

const buttonProps = button.parts[0]!.props ?? [];
export default component({
  slug: "map",
  title: "Map",
  group: "navigation",
  summary: "Pan and zoom a geographic layer, select a location and return to the original view.",
  analogy: "A printed map under a moving window, with pins that stay the same size.",
  whenToUse:
    "Use it for places on a bounded illustration, campus or regional map. Use Map Chart to compare numeric values across areas.",
  steps: {
    main: "Give Map the west, east, south and north edges of your artwork in degrees. The built-in projection is linear in longitude and latitude. Supply a north-up equirectangular image that fits those bounds.",
    supporting:
      "Size MapViewport and give it an accessible name. Fill MapLayer with decorative artwork. Add MapMarker buttons as siblings of the layer, each with a unique value, coordinates and a name.",
    behavior:
      "Use value for the selected marker and view for the center and zoom. Add directional and zoom buttons outside the viewport. The example uses a fictional harbour and keeps every location in a list for people who prefer to browse by name.",
    code: snippet,
  },
  snippet,
  imports: ["Map", "MapViewport", "MapLayer", "MapMarker", "MapControl", "Status"],
  parts: [
    p("Map", "root", "Shares the visible area and selected location.", false, false, [
      prop("as", "ElementType", "Optional wrapper element."),
      prop(
        "bounds",
        "MapBounds",
        "West and east longitudes from −180 to 180, south and north latitudes from −90 to 90. Defaults to the full world. Split artwork that crosses the antimeridian.",
      ),
      prop(
        "value / defaultValue",
        "string",
        "Selected or initially selected marker identifier. Empty by default, which means none.",
      ),
      prop(
        "onChange",
        "(value: string) => void",
        "Reports a marker selection or an empty string when toggled off.",
      ),
      prop(
        "view / defaultView",
        "MapView",
        "Controlled or initial longitude, latitude and zoom. Zoom ranges from 1 to 32. Reset returns to defaultView, which defaults to the full layer.",
      ),
      prop(
        "onViewChange",
        "(view: MapView) => void",
        "Reports the next center and zoom inside the bounds.",
      ),
    ]),
    p(
      "MapViewport",
      "region",
      "The focusable, clipped map area. Set its size with CSS.",
      true,
      false,
      [
        prop("as", "ElementType", "Defaults to div."),
        prop("aria-label", "string", "Give the window a name, or use aria-labelledby."),
      ],
    ),
    p(
      "MapLayer",
      "graphic",
      "A decorative background that moves and scales with the view.",
      true,
      false,
      [prop("as", "ElementType", "Defaults to div. Fill it without cropping the artwork.")],
    ),
    p("MapMarker", "item", "A toggle button centered on a visible location.", true, false, [
      prop("value", "string", "A unique location identifier."),
      prop(
        "latitude / longitude",
        "number",
        "Geographic position in degrees. Invalid coordinates are skipped.",
      ),
      ...buttonProps,
    ]),
    p(
      "MapControl",
      "trigger",
      "Pan, zoom or restore the starting view with a button.",
      true,
      false,
      [
        prop(
          "action",
          '"north" | "south" | "east" | "west" | "zoom-in" | "zoom-out" | "reset"',
          "Pan a quarter of the viewport, double or halve the scale, or reset the view.",
        ),
        ...buttonProps,
      ],
    ),
  ],
  keyboard: [
    { keys: ["Tab"], action: "Visit the map, visible markers and controls in document order." },
    {
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
      action: "Pan the focused viewport by a quarter of its width or height.",
    },
    { keys: ["+", "-"], action: "Double or halve the zoom on the focused viewport." },
    { keys: ["Home"], action: "Restore the initial view without clearing the selection." },
    { keys: ["Escape"], action: "Cancel a drag in progress." },
    {
      keys: ["Enter", "Space"],
      action: "Activate the focused control or toggle the focused marker.",
    },
  ],
  stateHooks: [
    { attribute: "[data-dragging]", on: "MapViewport", meaning: "A pointer is panning the map." },
    {
      attribute: "[data-selected]",
      on: "MapMarker",
      meaning: "The location is selected and aria-pressed is true.",
    },
    {
      attribute: "[aria-disabled]",
      on: "MapControl",
      meaning: "The map has reached the limit for this action.",
    },
  ],
  form: "Map shares state without submitting it. Use the selected marker ID in your own form or application.",
  accessibility: [
    "Use the APG button pattern for controls and toggle buttons for markers. Keep marker names stable. Selection is exposed through aria-pressed. Markers outside the viewport leave the tab order, so provide a text list that can bring every location back into view.",
    "Provide a button for every pan direction and zoom action so dragging is optional. On the focused viewport + and − also adjust zoom. Browser zoom shortcuts are left alone.",
    "Keep controls outside the decorative layer, which is hidden from assistive technology. Include meaningful locations, directions or distances in text.",
  ],
  related: ["map-chart", "description-list", "toggle-button"],
});
