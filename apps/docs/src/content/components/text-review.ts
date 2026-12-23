import { component, p, prop } from "../define.js";

export default component({
  slug: "text-review",
  title: "Text Review",
  group: "navigation",
  summary: "Highlight a passage and discuss it in context.",
  analogy: "Margin notes that follow a passage when it wraps.",
  whenToUse: "Use it when reviewers need to discuss specific passages in a document.",
  steps: {
    main: "Wrap the passage and its review controls in TextReview. Pass the annotations your app stores.",
    supporting:
      "Use TextReviewPassage for formatted text and TextReviewSelection for keyboard selection. TextReviewAdd sends the selection to your app.",
    behavior:
      "Use TextReviewComment for each note or thread. Style the document ranges with ::highlight(comp0-text-review) and ::highlight(comp0-text-review-active).",
    code: '<TextReview annotations={annotations} onCreate={addAnnotation}>\n  <TextReviewPassage>\n    Review the <strong>field report</strong>.\n  </TextReviewPassage>\n  <TextReviewSelection aria-label="Select text with the keyboard" />\n  <TextReviewAdd>Add highlight</TextReviewAdd>\n  <TextReviewComment value="report">Field report comments</TextReviewComment>\n</TextReview>;',
  },
  imports: [
    "TextReview",
    "TextReviewPassage",
    "TextReviewSelection",
    "TextReviewAdd",
    "TextReviewComment",
  ],
  snippet:
    '<TextReview annotations={annotations} onCreate={addAnnotation}><TextReviewPassage>Review the field report.</TextReviewPassage><TextReviewSelection aria-label="Select text with the keyboard" /><TextReviewAdd>Add highlight</TextReviewAdd><TextReviewComment value="report">Field report comments</TextReviewComment></TextReview>',
  parts: [
    p(
      "TextReview",
      "root",
      "Connects the text, review controls, and host annotations.",
      false,
      false,
      [
        prop("as", "ElementType", "Renders an optional wrapper."),
        prop(
          "annotations",
          "readonly TextReviewAnnotation[]",
          "Host-owned values and serialized text anchors. Anchors are compared by content.",
        ),
        prop(
          "value / defaultValue",
          "string",
          "Selected or initially selected annotation value, or an empty string for none.",
        ),
        prop("onChange", "(value: string) => void", "Reports which annotation was selected."),
        prop(
          "onCreate",
          "(anchor: TextReviewAnchor) => void",
          "Receives UTF-16 offsets and the quoted text with its surrounding context.",
        ),
      ],
    ),
    p(
      "TextReviewPassage",
      "region",
      "Selectable document text and the target for saved highlight ranges.",
      true,
      false,
    ),
    p(
      "TextReviewSelection",
      "input",
      "Read-only copy of the passage for native keyboard selection.",
      true,
      false,
    ),
    p(
      "TextReviewAdd",
      "trigger",
      "Sends the selected anchor to the host app through onCreate.",
      true,
      false,
    ),
    p(
      "TextReviewComment",
      "trigger",
      "Selects an annotation and brings its passage into view.",
      true,
      false,
      [prop("value", "string", "The value of the annotation to select.")],
    ),
  ],
  keyboard: [
    {
      keys: ["Shift", "ArrowLeft", "ArrowRight"],
      action: "Select a passage in the read-only text area.",
    },
    { keys: ["Tab", "Enter"], action: "Reach and activate Add highlight or a saved highlight." },
  ],
  stateHooks: [
    {
      attribute: "[data-selected]",
      on: "TextReviewComment",
      meaning: "The linked annotation is selected.",
    },
    {
      attribute: "[data-value]",
      on: "TextReviewComment",
      meaning: "The annotation value.",
    },
  ],
  form: "The selection field is read-only. Comment submission and storage belong to the host application.",
  accessibility: [
    "Label the keyboard selection field and keep it available alongside mouse selection.",
    "Provide a named button for each annotation so keyboard and screen-reader users can reach comments.",
    "Use text and pressed state to identify the active annotation alongside its highlight color.",
  ],
  related: ["citation", "text-area"],
});
