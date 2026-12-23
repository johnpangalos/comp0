import { component, p, prop } from "../define.js";

export default component({
  slug: "popover",
  title: "Popover",
  group: "pickers",
  summary: "A small non-modal layer attached to a trigger.",
  analogy: "Like a note that pops out beside the thing it explains.",
  whenToUse: "Use it for extra controls or detail that should not block the page.",
  steps: {
    main: "Start Popover with PopoverTrigger.",
    supporting: "Put PopoverContent after it and pick a placement such as bottom start.",
    behavior: "Use a visible label for the trigger.",
    code: '<Popover>\n  <PopoverTrigger>More</PopoverTrigger>\n  <PopoverContent placement="bottom start" offset={8}>\n    <PopoverArrow />\n    <PopoverTitle>New release</PopoverTitle>\n    <PopoverDescription>Version 0.1 is ready.</PopoverDescription>\n    <PopoverClose>Got it</PopoverClose>\n  </PopoverContent>\n</Popover>;',
  },
  imports: [
    "Popover",
    "PopoverArrow",
    "PopoverClose",
    "PopoverContent",
    "PopoverDescription",
    "PopoverTitle",
    "PopoverTrigger",
  ],
  snippet:
    '<Popover>\n  <PopoverTrigger>More</PopoverTrigger>\n  <PopoverContent placement="bottom start" offset={8}>\n    <PopoverArrow />\n    <PopoverTitle>New release</PopoverTitle>\n    <PopoverDescription>Version 0.1 is ready.</PopoverDescription>\n    <PopoverClose>Got it</PopoverClose>\n  </PopoverContent>\n</Popover>;',
  parts: [
    p("Popover", "root", "Non-modal open-state provider.", false, false, [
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
    ]),
    p("PopoverTrigger", "trigger", "Button that opens content.", true, false, [
      prop(
        "as",
        "ElementType | Fragment",
        "Fragment merges the trigger onto your own element child.",
      ),
    ]),
    p("PopoverContent", "content", "Non-modal floating content.", true, false, [
      prop(
        "as",
        "ElementType | Fragment",
        "Element or component rendered in place of the default; Fragment merges the part onto your own element child.",
      ),
      prop(
        "aria-label",
        "string",
        "Accessible name when there is no PopoverTitle; the content is a dialog.",
      ),
      prop("popover", '"auto" | "manual" | "none"', "Top-layer mode; auto by default."),
      prop(
        "placement",
        "PopoverPlacement",
        'Trigger side to open on, such as "bottom start"; flips when there is no room.',
      ),
      prop("offset", "number", "Pixel gap between the trigger and the surface."),
      prop(
        "unmountOnClose",
        "boolean",
        "Mounts the children only while open, so each opening starts fresh; they stay until the exit animation ends.",
      ),
    ]),
    p(
      "PopoverTitle",
      "label",
      "Heading that names the popover; put it anywhere inside, also in your own component.",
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
      "PopoverDescription",
      "feedback",
      "Text that describes the popover to assistive technology.",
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
      "PopoverClose",
      "trigger",
      "Button that closes the popover, without a form or open state of your own.",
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
          "Runs first; call event.preventDefault() to keep the popover open.",
        ),
      ],
    ),
    p("PopoverArrow", "content", "Optional decorative arrow inside PopoverContent.", true, true, [
      prop(
        "as",
        "ElementType | Fragment",
        "Element or component rendered in place of the default; Fragment merges the part onto your own element child.",
      ),
    ]),
  ],
  keyboard: [
    { keys: ["Enter"], action: "Opens or closes from trigger." },
    { keys: ["Space"], action: "Opens or closes from trigger." },
    { keys: ["Escape"], action: "Closes and restores trigger focus." },
  ],
  stateHooks: [
    {
      attribute: "[data-open]",
      on: "PopoverTrigger, PopoverContent",
      meaning: "The popover is open.",
    },
    {
      attribute: ":popover-open",
      on: "PopoverContent",
      meaning: "Native pseudo-class equivalent.",
    },
  ],
  form: "No native form behavior.",
  accessibility: [
    "Name the trigger so people know what opens, and the content with PopoverTitle or aria-label.",
    "Do not put essential instructions only in a popover.",
    "PopoverArrow is decorative and should not carry meaning.",
  ],
  related: ["dialog", "menu", "tooltip"],
});
