import { component, p, prop } from "../define.js";

export default component({
  slug: "video-review",
  title: "Video Review",
  group: "navigation",
  summary: "Select a video frame or segment, then seek to feedback on the timeline.",
  analogy: "Play the clip, mark a time, and attach feedback at that point.",
  whenToUse: "Use it when feedback refers to a particular moment or range in recorded footage.",
  steps: {
    main: "Place VideoReviewMedia and a labelled VideoReviewScrubber inside VideoReview.",
    supporting:
      "Use VideoReviewCapture to capture a frame or either segment boundary at the playhead. onCreate reports the captured frame or segment so your app can collect and save a comment.",
    behavior:
      "Render each saved comment as a VideoReviewMarker. Selecting it pauses and seeks to its time, and value tracks which one is selected. VideoReviewPreview exposes the captured range for styling. To let people drag a span, keep the range in draft and edit it with a RangeSlider over the scrubber.",
    code: '<VideoReview value={selected} onChange={setSelected} onCreate={draftComment}>\n  <VideoReviewMedia src="/clip.webm" />\n  <VideoReviewScrubber aria-label="Video position" />\n  <VideoReviewCapture edge="frame">Use current frame</VideoReviewCapture>\n  <VideoReviewCapture edge="start">Set segment start</VideoReviewCapture>\n  <VideoReviewCapture edge="end">Set segment end</VideoReviewCapture>\n  <VideoReviewMarker value="note" annotation={{ kind: "frame", time: 2 }}>\n    Check the blue swatch.\n  </VideoReviewMarker>\n</VideoReview>;',
  },
  imports: [
    "VideoReview",
    "VideoReviewMedia",
    "VideoReviewScrubber",
    "VideoReviewCapture",
    "VideoReviewMarker",
    "VideoReviewPreview",
  ],
  snippet:
    '<VideoReview><VideoReviewMedia src="/clip.webm" /><VideoReviewScrubber aria-label="Video position" /><VideoReviewCapture edge="frame">Use current frame</VideoReviewCapture></VideoReview>',
  parts: [
    p(
      "VideoReview",
      "root",
      "Shares playback, the captured range, and the selection between the parts.",
      false,
      true,
      [
        prop("as", "ElementType", "Optional element for wrapping the review."),
        prop(
          "value / defaultValue",
          "string",
          "Selected or initially selected annotation value, or an empty string for none.",
        ),
        prop(
          "onChange",
          "(value: string) => void",
          "Reports the annotation selected through a marker.",
        ),
        prop(
          "draft",
          "VideoReviewAnnotation",
          "Captured frame or segment, when the application also edits it with its own control such as a RangeSlider. Update it from onCreate.",
        ),
        prop(
          "onCreate",
          "(annotation: VideoReviewAnnotation) => void",
          "Reports the captured frame, or the segment with its updated boundary, in seconds.",
        ),
      ],
    ),
    p(
      "VideoReviewMedia",
      "region",
      "The native video element. Supply one per review, with the controls and accessible alternatives your source needs.",
    ),
    p(
      "VideoReviewScrubber",
      "input",
      "Labelled native range input for the playback position, in seconds. The default step is any. Pass aria-valuetext to localize the announced times.",
    ),
    p(
      "VideoReviewCapture",
      "trigger",
      "Pauses playback and captures the playhead time.",
      true,
      false,
      [
        prop(
          "edge",
          '"frame" | "start" | "end"',
          "Captures a frame or sets the named boundary of the segment.",
        ),
      ],
    ),
    p(
      "VideoReviewMarker",
      "item",
      "A saved comment. Selecting it pauses and seeks to its frame or segment start.",
      true,
      false,
      [
        prop("value", "string", "Unique annotation identity."),
        prop("annotation", "VideoReviewAnnotation", "Frame or segment the comment refers to."),
      ],
    ),
    p("VideoReviewPreview", "value", "Decorative element exposing the captured range for styling."),
  ],
  keyboard: [
    {
      keys: ["Tab"],
      action: "Moves among the video controls, scrubber, capture buttons, and comments.",
    },
    {
      keys: ["ArrowLeft", "ArrowRight"],
      action:
        "Moves the focused scrubber by one step, or an end of the span when its handle is focused.",
    },
    {
      keys: ["Home", "End"],
      action: "Moves the focused scrubber to the start or end of its range.",
    },
    {
      keys: ["Enter", "Space"],
      action: "Captures a time or seeks to a comment when its button is focused.",
    },
  ],
  stateHooks: [
    {
      attribute: "[data-kind='frame']",
      on: "VideoReviewMarker, VideoReviewPreview",
      meaning: "The annotation or captured range covers one frame.",
    },
    {
      attribute: "[data-kind='segment']",
      on: "VideoReviewMarker, VideoReviewPreview",
      meaning: "The annotation or captured range covers a range of time.",
    },
    {
      attribute: "[data-selected]",
      on: "VideoReviewMarker",
      meaning: "The marker is the selected annotation.",
    },
    {
      attribute: "[data-value]",
      on: "VideoReviewMarker",
      meaning: "The annotation value.",
    },
  ],
  form: "The application owns the comments and saves them. onCreate reports the captured frame or segment alongside the time in seconds. Video Review does not submit form values or save comments.",
  accessibility: [
    "Label the scrubber and each capture button. Keep comment text visible on markers so their purpose does not depend on marker color.",
    "Provide captions and any other accessible alternative appropriate to your video source. The built-in media element retains the browser's playback controls by default.",
    "Markers and the preview set the CSS custom properties --comp0-video-review-start and --comp0-video-review-end to position timeline markers. Both represent percentages of the loaded video's duration. Provide a visible or announced text equivalent for the captured time.",
  ],
  related: ["animation-viewer", "audio-review", "range-slider", "image-review", "text-review"],
});
