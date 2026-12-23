import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Button } from "../button/index.js";
import { Status } from "../status/index.js";
import { Map, MapControl, MapLayer, MapMarker, MapViewport } from "./index.js";

const bounds = { west: -4.8, east: -4.7, north: 50.064, south: 50 };
const places = [
  { id: "museum", name: "Maritime Museum", latitude: 50.0327, longitude: -4.7714 },
  { id: "park", name: "East Park", latitude: 50.047, longitude: -4.744 },
];

function Harbour() {
  const [value, setValue] = useState("museum");
  return (
    <Map
      as="div"
      bounds={bounds}
      defaultView={{ latitude: 50.032, longitude: -4.75, zoom: 1.35 }}
      value={value}
      onChange={setValue}
    >
      <MapViewport aria-label="Harbour map" aria-describedby="hint">
        <MapLayer>
          <img src="/harbour-map.svg" alt="Artwork" />
        </MapLayer>
        {places.map(({ id, name, latitude, longitude }) => (
          <MapMarker
            key={id}
            value={id}
            aria-label={name}
            latitude={latitude}
            longitude={longitude}
          >
            <svg aria-hidden="true" />
          </MapMarker>
        ))}
      </MapViewport>
      <MapControl action="zoom-out" aria-label="Zoom out">
        <svg aria-hidden="true" />
      </MapControl>
      <MapControl action="zoom-in" aria-label="Zoom in">
        <svg aria-hidden="true" />
      </MapControl>
      <p id="hint">Drag or use arrow keys to pan.</p>
      <Status>{places.find((place) => place.id === value)?.name ?? "No place selected"}</Status>
      <ul aria-label="All places">
        {places.map(({ id, name }) => (
          <li key={id}>
            <Button
              aria-current={id === value ? "location" : undefined}
              onClick={() => setValue(id)}
            >
              {name}
            </Button>
          </li>
        ))}
      </ul>
    </Map>
  );
}

async function start() {
  const view = setup(<Harbour />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function heard(action: () => Promise<unknown>) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

describe("map for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the map with its instructions, markers and controls, and no artwork", async () => {
    await start();
    for (let step = 0; step < 18; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("group, Harbour map, Drag or use arrow keys to pan.");
    // The virtual reader also reads a button's value attribute; browsers do not expose it.
    expect(spoken).toContain("button, Maritime Museum, museum, pressed");
    expect(spoken).toContain("button, East Park, park, not pressed");
    expect(spoken).toContain("button, Zoom out");
    expect(spoken).toContain("button, Maritime Museum, current location");
    expect(spoken.join()).not.toContain("Artwork");
  });

  it("announces the place picked on the map", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, East Park, park, not pressed");
    expect(await heard(() => user.keyboard("{Enter}"))).toContain("polite: East Park");
    expect(await heard(() => user.keyboard("{Enter}"))).toContain("polite: No place selected");
  });

  it("says a zoom control is disabled at its limit and drops markers out of view", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "group, Harbour map, Drag or use arrow keys to pan.",
    );
    await user.keyboard("++++++++");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Zoom out");
    expect(await heard(() => user.tab())).toEqual(["button, Zoom in, disabled"]);
  });
});
