import { page } from "vitest/browser";
import { describeApg } from "../../test/apg/harness.js";
import { button } from "../../test/apg/patterns/button.js";
import { LiveCursors, LiveCursorsFollow } from "../index.js";

describeApg("LiveCursorsFollow", button, {
  ui: (
    <LiveCursors aria-label="Shared page">
      <LiveCursorsFollow value="maya">Go to Maya</LiveCursorsFollow>
    </LiveCursors>
  ),
  subject: { button: page.getByRole("button", { name: "Go to Maya" }) },
});
