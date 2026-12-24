import { component, p, prop } from "../define.js";

export default component({
  slug: "live-cursors",
  title: "Live Cursors",
  group: "navigation",
  summary:
    "Other people's pointers and selected text on a shared surface, with a way to join them.",
  analogy: "Like seeing everyone's fingers on the same map.",
  whenToUse:
    "Use it on documents and boards that several people work on at once. When it is enough to know who is there use Presence.",
  steps: {
    main: "Wrap the shared surface in LiveCursors and give it position: relative.",
    supporting:
      "Render a LiveCursor per pointer. Put shared text in LiveCursorsText and add a LiveSelection per selection.",
    behavior:
      "Send what onMove and onSelectText report through your own connection, and offer a LiveCursorsFollow button per person.",
    code: '<LiveCursors aria-label="Shared page" onMove={send} className="relative">\n  <LiveCursorsText onSelectText={sendSelection}>{text}</LiveCursorsText>\n  <LiveCursor\n    value="maya"\n    x={0.4}\n    y={0.2}\n    className="absolute left-(--comp0-live-cursor-x) top-(--comp0-live-cursor-y)"\n  >\n    Maya\n  </LiveCursor>\n  <LiveCursorsFollow value="maya">Go to Maya</LiveCursorsFollow>\n</LiveCursors>;',
  },
  imports: ["LiveCursor", "LiveCursors", "LiveCursorsFollow", "LiveCursorsText", "LiveSelection"],
  snippet:
    '<LiveCursors aria-label="Shared page"><LiveCursorsText>We left at six.</LiveCursorsText><LiveSelection value="maya" anchor={{ start: 3, end: 7, exact: "left", prefix: "We ", suffix: " at six." }} /><LiveCursor value="maya" x={0.4} y={0.2}>Maya</LiveCursor><LiveCursorsFollow value="maya">Go to Maya</LiveCursorsFollow></LiveCursors>',
  parts: [
    p("LiveCursors", "root", "The shared surface.", true, false, [
      prop(
        "onMove",
        "(point: LiveCursorPoint | null) => void",
        "This person's pointer as fractions of the surface, at most once a frame, and null when it leaves.",
      ),
      prop("as", "ElementType", "Renders another element in place of the div."),
    ]),
    p("LiveCursorsText", "region", "The text people select in.", true, true, [
      prop(
        "onSelectText",
        "(anchor: TextReviewAnchor | null) => void",
        "This person's selected text, and null once nothing is selected.",
      ),
    ]),
    p("LiveCursor", "value", "Someone's pointer.", true, true, [
      prop("value", "string", "Identifies the person."),
      prop("x / y", "number", "Position as a fraction of the surface, from 0 to 1."),
    ]),
    p(
      "LiveSelection",
      "value",
      "Someone's selected text, painted as a CSS highlight.",
      false,
      true,
      [
        prop("value", "string", "Identifies the person."),
        prop("anchor", "TextReviewAnchor", "What onSelectText reported on their side."),
        prop(
          "highlight",
          "string",
          "The CSS highlight name to style with ::highlight(). Defaults to comp0-live-selection.",
        ),
      ],
    ),
    p("LiveCursorsFollow", "trigger", "Goes to where a person is working.", true, true, [
      prop("value", "string", "The person to go to."),
    ]),
  ],
  keyboard: [
    {
      keys: ["Enter"],
      action: "Scrolls to the person and moves focus there.",
      scope: "On LiveCursorsFollow",
    },
  ],
  stateHooks: [
    {
      attribute: "--comp0-live-cursor-x",
      on: "LiveCursor",
      meaning: "Distance from the left as a percentage.",
    },
    {
      attribute: "--comp0-live-cursor-y",
      on: "LiveCursor",
      meaning: "Distance from the top as a percentage.",
    },
  ],
  form: "Live Cursors creates no form values.",
  accessibility: [
    "Cursors are hidden from assistive technology, where constant movement is noise. LiveCursorsFollow is the equivalent: it moves focus to where the person is.",
    "Show a name with each cursor. A color alone does not say who it is.",
    "LiveSelection only paints, so assistive technology hears nothing of it. Write who selected which words next to the text, and describe their LiveCursorsFollow button with that sentence.",
    "If you animate the movement, stop it for prefers-reduced-motion.",
    "Keep LiveCursor outside LiveCursorsText, so names never become part of the text.",
    "Render each person's cursor in a component of its own, so one moving pointer does not render the rest.",
  ],
  related: ["presence", "text-review", "discussion"],
});
