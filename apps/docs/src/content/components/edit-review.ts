import { component, p, prop } from "../define.js";

export default component({
  slug: "edit-review",
  title: "Edit Review",
  group: "navigation",
  summary: "Proposed changes to a text, shown in place and accepted or rejected one at a time.",
  analogy: "Like an editor's red pen, where every mark comes with a yes and a no.",
  whenToUse:
    "Use it when a model or a colleague suggests changes to someone's text. To discuss a passage without changing it use Text Review.",
  steps: {
    main: "Give EditReview the current text and the proposed edits.",
    supporting:
      "Render EditReviewPassage, then one EditReviewItem per edit with its change and two buttons.",
    behavior:
      "Your app owns the text. Build edits from a rewritten text with diffEdits, and apply an accepted one with applyEdit.",
    code: "const [draft, setDraft] = useState({ text, edits: diffEdits(text, rewritten) });\n\n<EditReview\n  {...draft}\n  onAccept={(value) => setDraft(applyEdit(draft.text, draft.edits, value))}\n  onReject={(value) =>\n    setDraft({ ...draft, edits: draft.edits.filter((edit) => edit.value !== value) })\n  }\n>\n  <EditReviewPassage />\n  {/* one EditReviewItem per edit */}\n</EditReview>;",
  },
  imports: [
    "applyEdit",
    "diffEdits",
    "EditReview",
    "EditReviewAccept",
    "EditReviewChange",
    "EditReviewItem",
    "EditReviewPassage",
    "EditReviewReject",
  ],
  snippet:
    '<EditReview text="We left at six." edits={diffEdits("We left at six.", "We sailed at six.")}><EditReviewPassage /><EditReviewItem value="edit-1"><EditReviewChange /><EditReviewReject>Keep original</EditReviewReject><EditReviewAccept>Accept</EditReviewAccept></EditReviewItem></EditReview>',
  parts: [
    p("EditReview", "root", "Connects the text, the edits, and the decisions.", false, false, [
      prop("text", "string", "The current text, before any of the edits."),
      prop(
        "edits",
        "readonly EditReviewEdit[]",
        "Each edit has a value, an anchor into the text, and a replacement.",
      ),
      prop(
        "view",
        '"markup" | "original" | "result"',
        "Marks the changes up, or shows only the text before or after them.",
      ),
      prop(
        "value / defaultValue",
        "string",
        "The edit being looked at; an empty string means none.",
      ),
      prop("onChange", "(value: string) => void", "Receives the edit the person moved to."),
      prop("onAccept", "(value: string) => void", "Apply the edit, for example with applyEdit."),
      prop("onReject", "(value: string) => void", "Remove the edit from the list."),
      prop("as", "ElementType", "Renders an element around the review."),
    ]),
    p("EditReviewPassage", "region", "The text, with each change as deleted and inserted text."),
    p("EditReviewItem", "item", "One change and its decision.", true, false, [
      prop("value", "string", "The edit this item decides on."),
    ]),
    p("EditReviewChange", "value", "The old and new text of the change. It names the item."),
    p("EditReviewReject", "trigger", "Keeps the original text."),
    p("EditReviewAccept", "trigger", "Accepts the change; disabled when it cannot be placed."),
  ],
  keyboard: [
    {
      keys: ["Tab"],
      action: "Moves through the decisions and highlights each change in the text.",
    },
    { keys: ["Enter"], action: "Decides, then moves to the same button on the next change." },
  ],
  stateHooks: [
    {
      attribute: "[data-selected]",
      on: "EditReviewItem, EditReviewPassage",
      meaning: "The change being looked at. In the passage it is on the marked change.",
    },
    {
      attribute: "[data-unavailable]",
      on: "EditReviewItem",
      meaning: "The text to replace is gone, or an earlier edit covers it.",
    },
    { attribute: "[data-view]", on: "EditReviewPassage", meaning: "markup, original, or result." },
  ],
  form: "EditReview creates no form values.",
  accessibility: [
    "Changes are real del and ins elements, so the difference never depends on color. Keep the strikethrough and underline, or replace them with something as visible.",
    "Many screen readers skip del and ins, so give each EditReviewItem an aria-label such as “Replace left with sailed”.",
    "Offer the view without markup, because marked-up text is hard to read through.",
    "After a decision focus moves to the next change, and to the passage when none is left.",
    "An edit is placed only where its text and at least one neighbour match, so a stale suggestion is never applied in the wrong spot.",
  ],
  related: ["text-review", "discussion", "tool-call"],
});
