import { expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Map, MapControl, MapMarker, MapViewport } from "./index.js";

it("keeps selection independent of the view and respects controlled changes and cancelled clicks", async () => {
  const change = vi.fn();
  const view = vi.fn();
  const { getByRole, user } = setup(
    <Map
      value="north"
      view={{ latitude: 0, longitude: 0, zoom: 2 }}
      onChange={change}
      onViewChange={view}
    >
      <MapViewport aria-label="Coast">
        <MapMarker value="north" latitude={10} longitude={12}>
          North
        </MapMarker>
        <MapMarker
          value="beach"
          latitude={-10}
          longitude={5}
          onClick={(event) => event.preventDefault()}
        >
          Beach
        </MapMarker>
      </MapViewport>
      <MapControl action="east">East</MapControl>
    </Map>,
  );
  const north = getByRole("button", { name: "North" });
  await user.click(getByRole("button", { name: "Beach" }));
  expect(change).not.toHaveBeenCalled();
  await user.click(north);
  expect(change).toHaveBeenCalledWith("");
  expect(north.getAttribute("aria-pressed")).toBe("true");
  await user.click(getByRole("button", { name: "East" }));
  expect(view).toHaveBeenCalledWith({ latitude: 0, longitude: 45, zoom: 2 });
  expect(change).toHaveBeenCalledTimes(1);
});

it("removes offscreen markers from the tab order and restores their selection on reset", async () => {
  const { getByRole, queryByRole, user } = setup(
    <Map defaultValue="pier">
      <MapViewport aria-label="Harbour">
        <MapMarker value="pier" latitude={0} longitude={120}>
          Pier
        </MapMarker>
      </MapViewport>
      <MapControl action="reset">Reset</MapControl>
    </Map>,
  );
  const surface = getByRole("group");
  await user.tab();
  expect(document.activeElement).toBe(surface);
  await user.keyboard("+");
  expect(queryByRole("button", { name: "Pier" })).toBeNull();
  await user.tab();
  expect(document.activeElement).toBe(getByRole("button", { name: "Reset" }));
  await user.keyboard("{Enter}");
  expect(getByRole("button", { name: "Pier" }).getAttribute("aria-pressed")).toBe("true");
});
