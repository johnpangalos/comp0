import { component, p, prop } from "../define.js";

export default component({
  slug: "drawer",
  title: "Drawer",
  group: "pickers",
  summary: "An edge-anchored modal panel that slides in and can be swiped away.",
  analogy: "Like a sliding tray that pulls out from the side of a cabinet and pushes back shut.",
  whenToUse:
    "Use it for secondary tasks such as settings, filters, or a cart that belong beside the page rather than over its center.",
  steps: {
    main: "Start Drawer with DrawerTrigger and pick the side the panel anchors to.",
    supporting:
      "Put DrawerContent with a DrawerTitle after the trigger and anchor its styles with the data-side attribute.",
    behavior:
      "Keep a DrawerClose inside; dragging the panel toward its edge or pressing Escape also dismisses it.",
    code: '<Drawer side="right">\n  <DrawerTrigger>Open settings</DrawerTrigger>\n  <DrawerContent>\n    <DrawerTitle>Settings</DrawerTitle>\n    <DrawerDescription>Changes save as you make them.</DrawerDescription>\n    <DrawerClose>Done</DrawerClose>\n  </DrawerContent>\n</Drawer>;',
  },
  imports: [
    "Drawer",
    "DrawerClose",
    "DrawerContent",
    "DrawerDescription",
    "DrawerTitle",
    "DrawerTrigger",
  ],
  snippet:
    '<Drawer side="right">\n  <DrawerTrigger>Open settings</DrawerTrigger>\n  <DrawerContent>\n    <DrawerTitle>Settings</DrawerTitle>\n    <DrawerDescription>Changes save as you make them.</DrawerDescription>\n    <DrawerClose>Done</DrawerClose>\n  </DrawerContent>\n</Drawer>;',
  parts: [
    p(
      "Drawer",
      "root",
      "Wrapper-free provider for the drawer's open state and anchored side.",
      false,
      false,
      [
        prop(
          "as",
          "ElementType",
          "Renders a wrapper element that carries the root's data attributes and DOM props; without it the root renders no DOM.",
        ),
        prop(
          "id",
          "string",
          "Base for the generated trigger and content ids; also the wrapper id when as is set.",
        ),
        prop("open / defaultOpen", "boolean", "Controlled or initial open state."),
        prop("onOpenChange", "(open: boolean) => void", "Receives the next open state."),
        prop(
          "side",
          '"left" | "right" | "top" | "bottom"',
          'Edge the panel anchors to; defaults to "right".',
        ),
      ],
    ),
    p("DrawerTrigger", "trigger", "Button that opens the drawer.", true, false, [
      prop(
        "as",
        "ElementType | Fragment",
        "Fragment merges the trigger onto your own element child.",
      ),
    ]),
    p(
      "DrawerContent",
      "content",
      "Native modal panel anchored to one edge; dragging it toward that edge dismisses it.",
      true,
      false,
      [
        prop(
          "as",
          "ElementType | Fragment",
          "Element or component rendered in place of the default; Fragment merges the part onto your own element child.",
        ),
        prop(
          "aria-labelledby",
          "string",
          "Id of a heading outside DrawerContent; DrawerTitle needs no wiring.",
        ),
        prop("portal", "boolean", "Renders into document.body; on by default."),
        prop(
          "closedby",
          '"any" | "closerequest" | "none"',
          "Native dismissal policy; any adds light dismiss where supported.",
        ),
        prop(
          "unmountOnClose",
          "boolean",
          "Mounts the children only while open, so each opening starts fresh; they stay until the exit animation ends.",
        ),
      ],
    ),
    p(
      "DrawerTitle",
      "label",
      "Heading that names the drawer; put it anywhere inside, also in your own component.",
      true,
      true,
      [
        prop(
          "as",
          "ElementType | Fragment",
          "Another heading level or element in place of the h2; Fragment merges the part onto your own element child.",
        ),
        prop("id", "string", "Your own id for the heading; one is generated otherwise."),
      ],
    ),
    p(
      "DrawerDescription",
      "feedback",
      "Text that describes the drawer to assistive technology.",
      true,
      true,
      [
        prop(
          "as",
          "ElementType | Fragment",
          "Element or component rendered in place of the default; Fragment merges the part onto your own element child.",
        ),
        prop("id", "string", "Your own id for the text; one is generated otherwise."),
      ],
    ),
    p(
      "DrawerClose",
      "trigger",
      "Button that closes the drawer, without a form or open state of your own.",
      true,
      true,
      [
        prop(
          "as",
          "ElementType | Fragment",
          "Element or component rendered in place of the default; Fragment merges the part onto your own element child.",
        ),
        prop(
          "onClick",
          "(event) => void",
          "Runs first; call event.preventDefault() to keep the drawer open.",
        ),
      ],
    ),
  ],
  keyboard: [
    { keys: ["Escape"], action: "Closes and restores trigger focus." },
    { keys: ["Tab"], action: "Cycles inside the modal panel." },
  ],
  stateHooks: [
    {
      attribute: "[data-open]",
      on: "DrawerTrigger, DrawerContent",
      meaning: "The drawer is open.",
    },
    {
      attribute: "[data-side]",
      on: "DrawerContent",
      meaning: "The anchored edge, for positioning and slide transitions.",
    },
    {
      attribute: "[data-dragging]",
      on: "DrawerContent",
      meaning: "A dismiss drag is following the pointer.",
    },
  ],
  form: "Forms inside DrawerContent submit normally; method=dialog closes the drawer without navigation.",
  accessibility: [
    "Give the drawer a visible DrawerTitle; it names DrawerContent for you.",
    "The swipe gesture is purely additive; keep an explicit close action for keyboard and assistive users.",
    "Focus stays inside the modal panel while it is open and returns to the trigger on close.",
    "DrawerContent is a native dialog: contain scroll chaining on it and its backdrop, and lock the page with the same rule the Dialog page describes.",
  ],
  related: ["modal", "dialog", "alert-dialog"],
});
