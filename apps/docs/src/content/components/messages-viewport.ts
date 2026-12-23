import { component, p, prop } from "../define.js";

export default component({
  slug: "messages-viewport",
  title: "Messages Viewport",
  group: "navigation",
  summary: "A scrolling chat that follows new messages only while the reader is at the end.",
  analogy: "Like a passenger reading over your shoulder who never grabs the page.",
  whenToUse:
    "Use it around Messages whenever replies stream into a scrolling area. A conversation that scrolls with the page does not need it.",
  steps: {
    main: "Wrap the chat in MessagesFollow and put Messages inside MessagesViewport.",
    supporting: "Place MessagesLatest beside the viewport, over its lower edge.",
    behavior:
      "Give the viewport a height and overflow. It follows by itself and lets go when the reader scrolls up.",
    code: '<MessagesFollow>\n  <MessagesViewport aria-label="Conversation" className="h-80 overflow-y-auto">\n    <Messages aria-label="Messages">{/* Message items */}</Messages>\n  </MessagesViewport>\n  <MessagesLatest>{(unseen) => (unseen ? `${unseen} new` : "Latest")}</MessagesLatest>\n</MessagesFollow>;',
  },
  imports: ["MessagesFollow", "MessagesLatest", "MessagesViewport"],
  snippet:
    '<MessagesFollow><MessagesViewport aria-label="Conversation"><p>Hello.</p></MessagesViewport><MessagesLatest>Latest</MessagesLatest></MessagesFollow>',
  parts: [
    p("MessagesFollow", "root", "Connects the viewport and the button.", false, false, [
      prop("as", "ElementType", "Renders an element around both."),
    ]),
    p("MessagesViewport", "region", "The scrolling area, which is a tab stop."),
    p(
      "MessagesLatest",
      "trigger",
      "Returns to the newest message; renders only while away from it.",
      true,
      true,
      [
        prop(
          "children",
          "ReactNode | ((unseen: number) => ReactNode)",
          "The label, or a function that receives how many messages arrived meanwhile.",
        ),
      ],
    ),
  ],
  keyboard: [
    { keys: ["ArrowUp"], action: "Scrolls up and stops following.", scope: "In the viewport" },
    { keys: ["End"], action: "Returns to the end and follows again.", scope: "In the viewport" },
  ],
  stateHooks: [
    {
      attribute: "[data-following]",
      on: "MessagesViewport",
      meaning: "New content is kept in view.",
    },
  ],
  form: "MessagesViewport creates no form values.",
  accessibility: [
    "Name MessagesViewport with aria-label. It is focusable, so the keyboard can scroll it.",
    "Selecting text or focusing something in an older message also stops following, so content does not move under the reader.",
    "MessagesLatest leaves the page when pressed, and focus moves to the viewport.",
    "Messages still announces new messages. The viewport only decides what is in view.",
  ],
  related: ["messages", "message", "composer"],
});
