import { component, p, prop } from "../define.js";

export default component({
  slug: "modal",
  title: "Modal",
  group: "pickers",
  summary: "A complete modal task composed from the Dialog primitives.",
  analogy: "Like a temporary workbench placed over the page until one focused job is finished.",
  whenToUse:
    "Use this composition for short forms or focused tasks that must pause interaction with the page behind them.",
  steps: {
    main: "Start with Dialog and a DialogTrigger.",
    supporting: "Compose the heading, content, and actions inside DialogContent.",
    behavior: "Name the content with DialogTitle and provide a DialogClose.",
    code: "<Dialog>\n  <DialogTrigger>Edit profile</DialogTrigger>\n  <DialogContent>\n    <DialogTitle>Edit profile</DialogTitle>\n    <DialogDescription>Update the name your teammates see.</DialogDescription>\n    <DialogClose>Cancel</DialogClose>\n  </DialogContent>\n</Dialog>;",
  },
  imports: [
    "Dialog",
    "DialogClose",
    "DialogContent",
    "DialogDescription",
    "DialogTitle",
    "DialogTrigger",
  ],
  snippet:
    "<Dialog>\n  <DialogTrigger>Edit profile</DialogTrigger>\n  <DialogContent>\n    <DialogTitle>Edit profile</DialogTitle>\n    <DialogDescription>Update the name your teammates see.</DialogDescription>\n    <DialogClose>Cancel</DialogClose>\n  </DialogContent>\n</Dialog>;",
  parts: [
    p("Dialog", "root", "Wrapper-free provider for the composed modal state.", false, false, [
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
    p("DialogTrigger", "trigger", "Button that opens the modal.", true, false, [
      prop(
        "as",
        "ElementType | Fragment",
        "Fragment merges the trigger onto your own element child.",
      ),
    ]),
    p("DialogContent", "content", "Native modal surface containing the task.", true, false, [
      prop(
        "aria-labelledby",
        "string",
        "Id of a heading outside DialogContent; DialogTitle needs no wiring.",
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
    ]),
    p(
      "DialogTitle",
      "label",
      "Heading that names the modal; put it anywhere inside, also in your own component.",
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
      "Text that describes the modal to assistive technology.",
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
      "Button that closes the modal, without a form or open state of your own.",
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
          "Runs first; call event.preventDefault() to keep the modal open.",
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
      meaning: "The modal is open.",
    },
    { attribute: ":open", on: "DialogContent", meaning: "Native pseudo-class equivalent." },
  ],
  form: "Forms inside DialogContent submit normally; method=dialog closes the modal without navigation.",
  accessibility: [
    "Give the modal a visible DialogTitle; it names DialogContent for you.",
    "Keep the task short enough to understand without the page behind it.",
    "Include an explicit close action even when Escape can dismiss the modal.",
  ],
  related: ["dialog", "alert-dialog"],
  moreExamples: [
    {
      id: "drawer",
      title: "Right-side drawer",
      description: "Present a focused modal task from the right edge of the viewport.",
    },
  ],
});
