import { component, p, prop } from "../define.js";

export default component({
  slug: "presence",
  title: "Presence",
  group: "actions",
  summary: "Who else is here, with calm announcements when people join and leave.",
  analogy: "Like a host who says “Maya and Jon are here” once, not every time the door moves.",
  whenToUse:
    "Use it on shared documents, boards, and calls. For what people are doing on the page add Live Cursors.",
  steps: {
    main: "Render a PresenceList with one PresenceItem per person.",
    supporting: "Pass the same people to PresenceAnnouncement and turn each change into words.",
    behavior:
      "Your app supplies the people, without the one using the page. Let people mute the announcements.",
    code: '<>\n  <PresenceList aria-label="Here now">\n    {people.map((person) => (\n      <PresenceItem key={person.value}>{person.name}</PresenceItem>\n    ))}\n  </PresenceList>\n  <PresenceAnnouncement people={people} muted={muted}>\n    {({ joined, left }) => describe(joined, left)}\n  </PresenceAnnouncement>\n</>;',
  },
  imports: ["PresenceAnnouncement", "PresenceItem", "PresenceList"],
  snippet:
    '<div><PresenceList aria-label="Here now"><PresenceItem>Maya</PresenceItem></PresenceList><PresenceAnnouncement people={[{ value: "maya", name: "Maya" }]}>{({ joined, left }) => `${joined.length} joined, ${left.length} left`}</PresenceAnnouncement></div>',
  parts: [
    p("PresenceList", "region", "A native list of the people here."),
    p("PresenceItem", "item", "One person."),
    p(
      "PresenceAnnouncement",
      "feedback",
      "A polite live region for people joining and leaving.",
      true,
      true,
      [
        prop(
          "people",
          "readonly PresencePerson[]",
          "Everyone here, each with a stable value and a name. The first list is not announced.",
        ),
        prop(
          "delay",
          "number",
          "Milliseconds someone must be away to count as gone; arrivals within it are grouped. Defaults to 3000.",
        ),
        prop("muted", "boolean", "Stops the announcements."),
        prop(
          "children",
          "(change: PresenceChange) => ReactNode",
          "Receives who joined and who left, and returns the words to announce.",
        ),
      ],
    ),
  ],
  keyboard: [],
  stateHooks: [],
  form: "Presence creates no form values.",
  accessibility: [
    "Name PresenceList with aria-label, and include each person's name as text or as the image's alt.",
    "A dropped connection that returns within the delay is never announced as leaving.",
    "Give people a switch for muted. Someone writing may not want to hear who comes and goes.",
    "Muted changes are not saved up, so turning announcements on again starts quietly.",
  ],
  related: ["avatar", "live-cursors", "status"],
});
