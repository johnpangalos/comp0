import { component, p, prop } from "../define.js";

export default component({
  slug: "dialog",
  title: "Dialog",
  group: "pickers",
  summary: "A modal layer that asks people to finish or dismiss a focused task.",
  analogy: "Like stepping into a small room before returning to the hallway.",
  whenToUse: "Use it for work that should temporarily block the page behind it.",
  steps: {
    main: "Start Dialog with DialogTrigger.",
    supporting: "Put DialogContent after the trigger and name it with DialogTitle.",
    behavior: "Add DialogClose for a clear way out.",
    code: "<Dialog>\n  <DialogTrigger>Open details</DialogTrigger>\n  <DialogContent>\n    <DialogTitle>Details</DialogTitle>\n    <DialogDescription>Everything about this release.</DialogDescription>\n    <DialogClose>Done</DialogClose>\n  </DialogContent>\n</Dialog>;",
  },
  imports: [
    "Dialog",
    "DialogClose",
    "DialogContent",
    "DialogDescription",
    "DialogTitle",
    "DialogTrigger",
    "AutocompleteEmpty",
    "Status",
  ],
  snippet:
    "<Dialog>\n  <DialogTrigger>Open details</DialogTrigger>\n  <DialogContent>\n    <DialogTitle>Details</DialogTitle>\n    <DialogDescription>Everything about this release.</DialogDescription>\n    <DialogClose>Done</DialogClose>\n  </DialogContent>\n</Dialog>;",
  parts: [
    p("Dialog", "root", "Modal open-state provider.", false, false, [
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
    p("DialogTrigger", "trigger", "Button that opens the dialog.", true, false, [
      prop(
        "as",
        "ElementType | Fragment",
        "Fragment merges the trigger onto your own element child.",
      ),
    ]),
    p("DialogContent", "content", "Modal dialog element.", true, false, [
      prop(
        "as",
        "ElementType | Fragment",
        "Element or component rendered in place of the default; Fragment merges the part onto your own element child.",
      ),
      prop("aria-label", "string", "Accessible name when there is no DialogTitle."),
      prop("portal", "boolean", "Renders into document.body; on by default."),
      prop(
        "closedby",
        '"any" | "closerequest" | "none"',
        "Native dismissal policy; any adds light dismiss where supported.",
      ),
      prop("onClose", "(event) => void", "Native dialog close event."),
      prop(
        "unmountOnClose",
        "boolean",
        "Mounts the children only while open, so each opening starts fresh; they stay until the exit animation ends.",
      ),
    ]),
    p(
      "DialogTitle",
      "label",
      "Heading that names the dialog; put it anywhere inside, also in your own component.",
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
      "DialogDescription",
      "feedback",
      "Text that describes the dialog to assistive technology.",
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
      "DialogClose",
      "trigger",
      "Button that closes the dialog, without a form or open state of your own.",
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
          "Runs first; call event.preventDefault() to keep the dialog open.",
        ),
      ],
    ),
  ],
  keyboard: [
    { keys: ["Escape"], action: "Closes and restores trigger focus." },
    { keys: ["Tab"], action: "Cycles inside the modal." },
  ],
  stateHooks: [
    {
      attribute: "[data-open]",
      on: "DialogTrigger, DialogContent",
      meaning: "The dialog is open.",
    },
    { attribute: ":open", on: "DialogContent", meaning: "Native pseudo-class equivalent." },
  ],
  form: "No native form behavior; forms may live inside DialogContent. A close request sets the dialog's returnValue when onOpenChange closes the Dialog right away; a controlled Dialog that closes later sets returnValue on the element itself.",
  accessibility: [
    "Name DialogContent with DialogTitle, or with aria-label when it shows no heading. Development builds warn about a dialog without a name.",
    "Keep focus inside the modal until it closes.",
    "Keep the page still behind the modal: contain scroll chaining with overscroll-behavior on the dialog and its backdrop, and keep long content scrollable inside the dialog.",
    "Browsers that still scroll the page over the backdrop need one more rule. Give DialogContent a class and set overflow: hidden and scrollbar-gutter: stable on html:has(dialog.contain-modal-scroll:modal) so the page locks only while that modal is open.",
    "Include a clear way to finish or dismiss the task.",
    'Use DialogTrigger for the managed open button. Where invoker commands are supported, a native button targeting the DialogContent id with commandfor and command="show-modal", "close", or "request-close" uses the same open state. A controlled Dialog still decides whether to accept onOpenChange.',
  ],
  related: ["modal", "alert-dialog", "popover"],
  moreExamples: [
    {
      id: "command-palette",
      title: "Command palette",
      description:
        "Open a modal search from a ⌘K trigger, filter commands with Autocomplete, and run one to close the dialog.",
    },
  ],
});
