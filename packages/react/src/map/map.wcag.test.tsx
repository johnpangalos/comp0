import { expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Map, MapControl, MapMarker, MapViewport } from "./index.js";

it("acts on plus, minus and equals only while the viewport itself has focus", async () => {
  const change = vi.fn();
  const { getByRole, user } = setup(
    <Map onViewChange={change}>
      <MapViewport aria-label="World">
        <MapMarker value="origin" latitude={0} longitude={0}>
          Origin
        </MapMarker>
      </MapViewport>
      <input aria-label="Search" />
    </Map>,
  );
  await user.keyboard("+=-");
  await user.type(getByRole("textbox"), "+=-");
  await user.click(getByRole("button", { name: "Origin" }));
  await user.keyboard("+=-");
  expect(change).not.toHaveBeenCalled();
  await user.tab({ shift: true });
  await user.keyboard("+");
  expect(change).toHaveBeenCalledWith({ latitude: 0, longitude: 0, zoom: 2 });
});

it("pans, zooms and resets with single clicks on its controls", async () => {
  const change = vi.fn();
  const home = { latitude: 0, longitude: 0, zoom: 2 };
  const { getByRole, user } = setup(
    <Map defaultView={home} onViewChange={change}>
      <MapViewport aria-label="World" />
      <MapControl action="west">West</MapControl>
      <MapControl action="east">East</MapControl>
      <MapControl action="north">North</MapControl>
      <MapControl action="south">South</MapControl>
      <MapControl action="zoom-in">Zoom in</MapControl>
      <MapControl action="zoom-out">Zoom out</MapControl>
      <MapControl action="reset">Reset</MapControl>
    </Map>,
  );
  const press = async (name: string) => {
    await user.click(getByRole("button", { name }));
    return change.mock.lastCall?.[0];
  };
  expect(await press("West")).toEqual({ ...home, longitude: -45 });
  expect(await press("East")).toEqual(home);
  expect(await press("North")).toEqual({ ...home, latitude: 22.5 });
  expect(await press("South")).toEqual(home);
  expect(await press("Zoom in")).toEqual({ ...home, zoom: 4 });
  expect(await press("Zoom out")).toEqual(home);
  await press("East");
  expect(await press("Reset")).toEqual(home);
});
