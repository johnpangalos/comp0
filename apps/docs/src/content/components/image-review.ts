import { component, p, prop } from "../define.js";

const snippet =
  '<ImageReview value={selected} onChange={setSelected} mode="region" onCreate={draftComment}>\n  <ImageReviewSurface aria-label="Annotate the proof">\n    <img src="/proof.jpg" alt="Proof artwork" draggable={false} />\n    <ImageReviewMarker value="ink" annotation={inkRegion}>\n      1\n    </ImageReviewMarker>\n    <ImageReviewPreview />\n  </ImageReviewSurface>\n  <ImageReviewComment value="ink">Check the ink here.</ImageReviewComment>\n</ImageReview>;';

export default component({
  slug: "image-review",
  title: "Image Review",
  group: "navigation",
  summary: "Review an image using point and region annotations tied to comments.",
  analogy: "Pin a note to one spot or draw a box around the area that needs feedback.",
  whenToUse: "Use it when feedback should identify a place within a photo, mockup, or proof.",
  steps: {
    main: "Wrap the image and its marker buttons in ImageReviewSurface and make it a positioned box the size of the image. Markers expose their geometry as --comp0-image-review-x, -y, -width and -height, which you place with CSS.",
    supporting:
      "Style each ImageReviewMarker as a portrait and give it the same value as its ImageReviewComment button, so either one selects it. To open the comment in a speech bubble, render the marker as a PopoverTrigger inside a Popover whose open state follows the selection.",
    behavior:
      "Enable point or region creation with mode and onCreate. Collect and save the comment in the host app using the geometry from onCreate.",
    code: snippet,
  },
  snippet,
  imports: [
    "ImageReview",
    "ImageReviewSurface",
    "ImageReviewMarker",
    "ImageReviewPreview",
    "ImageReviewComment",
  ],
  parts: [
    p("ImageReview", "root", "Shares selection and creation settings.", false, false, [
      prop("as", "ElementType", "Optional wrapper element."),
      prop(
        "value / defaultValue",
        "string",
        "Selected or initially selected annotation identifier, or an empty string for none.",
      ),
      prop("onChange", "(value: string) => void", "Reports the selected identifier."),
      prop("mode", '"point" | "region"', "Enables creation of the selected annotation kind."),
      prop(
        "onCreate",
        "(annotation: ImageReviewAnnotation) => void",
        "Reports new geometry to the application.",
      ),
    ]),
    p(
      "ImageReviewSurface",
      "region",
      "Image box that receives pointer and keyboard creation input.",
      true,
      false,
      [
        prop("as", "ElementType", "Defaults to div."),
        prop("aria-label", "string", "Names the image annotation area when creation is enabled."),
        prop(
          "getPositionText",
          "(point: ImageReviewPoint, hasAnchor: boolean) => string",
          "Localizes the announced position and first-corner status.",
        ),
      ],
    ),
    p(
      "ImageReviewMarker",
      "item",
      "A selectable point or region over the image, positioned from its geometry custom properties.",
      true,
      false,
      [
        prop("as", "ElementType", "Defaults to button."),
        prop("value", "string", "Identifier shared with the corresponding comment button."),
        prop(
          "annotation",
          "ImageReviewAnnotation",
          "Point or rectangle in normalized image coordinates.",
        ),
      ],
    ),
    p(
      "ImageReviewPreview",
      "item",
      "Optional visual cursor or region outline during placement.",
      true,
      false,
      [
        prop("as", "ElementType", "Defaults to div."),
        prop(
          "annotation",
          "ImageReviewAnnotation",
          "Host draft geometry to display instead of the interaction cursor.",
        ),
      ],
    ),
    p(
      "ImageReviewComment",
      "trigger",
      "Selects the annotation associated with the host application's comment.",
      true,
      false,
      [
        prop("as", "ElementType", "Defaults to button."),
        prop("value", "string", "Identifier shared with the corresponding marker."),
      ],
    ),
  ],
  keyboard: [
    {
      keys: ["Tab"],
      action: "Reach the image creation surface and each marker and comment button.",
    },
    {
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
      action: "Move the cursor by one percent of the image. Hold Shift to move by ten percent.",
    },
    {
      keys: ["Enter", "Space"],
      action:
        "Place a point or set the first and then the opposite corner of a region. On a marker or comment button, select its annotation.",
    },
    { keys: ["Escape"], action: "Clear the first corner during region placement." },
    {
      keys: ["Escape"],
      action:
        "Close an open comment bubble and return to its marker, when the marker opens a Popover.",
    },
  ],
  stateHooks: [
    {
      attribute: "[data-value]",
      on: "ImageReviewMarker, ImageReviewComment",
      meaning: "The annotation identifier.",
    },
    {
      attribute: "[data-selected]",
      on: "ImageReviewMarker, ImageReviewComment",
      meaning: "The corresponding annotation is selected.",
    },
    {
      attribute: "[data-kind]",
      on: "ImageReviewMarker, ImageReviewPreview",
      meaning: "Point or region geometry.",
    },
  ],
  form: "The application owns the comments and saves them. onCreate returns the point or region geometry. Coordinates are fractions from 0 to 1 measured from the top-left of the displayed image. A region adds width and height in the same units.",
  accessibility: [
    "Name the annotation surface and describe its keyboard controls. The focused surface announces the cursor position and first corner through a status region.",
    "Provide a meaningful accessible name for each marker and a visible focus indicator for both marker and comment buttons.",
    "Draw a region by dragging, clicking two corners, or placing two corners with the keyboard. In a creation mode, existing markers stay keyboard-accessible and pointer gestures can start over an existing annotation.",
    "Size the surface to the image itself. Add outer padding to a separate wrapper and avoid letterboxing or cropping the image inside the surface.",
  ],
  related: ["popover", "model-review", "video-review", "text-review"],
});
