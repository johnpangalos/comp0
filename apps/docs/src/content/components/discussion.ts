import { component, p, prop } from "../define.js";

export default component({
  slug: "discussion",
  title: "Discussion",
  group: "navigation",
  summary: "A comment thread with replies that fold, and a way to resolve and reopen it.",
  analogy: "Like a sticky note people keep writing on until someone files it away.",
  whenToUse:
    "Use it for comments about something in particular, beside Text, Image, or Video Review. For a running conversation use Messages.",
  steps: {
    main: "Render one Discussion per thread and name it after what it is about.",
    supporting:
      "Add a DiscussionComment per comment, and put the replies and a Composer in DiscussionReplies.",
    behavior:
      "Handle onResolvedChange. Wrap several threads in DiscussionList so focus survives when one leaves.",
    code: '<DiscussionList aria-label="Comments">\n  <Discussion aria-label="On the wind" onResolvedChange={save}>\n    <DiscussionComment>Is this right?</DiscussionComment>\n    <DiscussionTrigger>2 replies</DiscussionTrigger>\n    <DiscussionReplies>{/* comments and a Composer */}</DiscussionReplies>\n    <DiscussionResolve>Resolve</DiscussionResolve>\n    <DiscussionReopen>Reopen</DiscussionReopen>\n  </Discussion>\n</DiscussionList>;',
  },
  imports: [
    "Discussion",
    "DiscussionComment",
    "DiscussionList",
    "DiscussionReopen",
    "DiscussionReplies",
    "DiscussionResolve",
    "DiscussionTrigger",
  ],
  snippet:
    '<DiscussionList aria-label="Comments"><Discussion aria-label="On the wind"><DiscussionComment>Is this right?</DiscussionComment><DiscussionTrigger>1 reply</DiscussionTrigger><DiscussionReplies><DiscussionComment>Yes, I checked.</DiscussionComment></DiscussionReplies><DiscussionResolve>Resolve</DiscussionResolve><DiscussionReopen>Reopen</DiscussionReopen></Discussion></DiscussionList>',
  parts: [
    p("DiscussionList", "root", "Several discussions together.", true, true),
    p("Discussion", "region", "One thread.", true, false, [
      prop(
        "open / defaultOpen",
        "boolean",
        "Whether the replies show. A resolved thread starts folded.",
      ),
      prop("onOpenChange", "(open: boolean) => void", "Receives the next open state."),
      prop("resolved / defaultResolved", "boolean", "Whether the thread is settled."),
      prop(
        "onResolvedChange",
        "(resolved: boolean) => void",
        "Called when a person resolves or reopens the thread.",
      ),
    ]),
    p("DiscussionComment", "item", "One comment, as an article."),
    p("DiscussionTrigger", "trigger", "Shows and hides the replies.", true, true),
    p("DiscussionReplies", "region", "The replies; stays mounted while folded.", true, true),
    p("DiscussionResolve", "trigger", "Resolves; renders only while unresolved.", true, true),
    p("DiscussionReopen", "trigger", "Reopens; renders only while resolved.", true, true),
  ],
  keyboard: [
    { keys: ["Enter"], action: "Folds, resolves, or reopens from the focused button." },
    { keys: ["Space"], action: "Folds, resolves, or reopens from the focused button." },
  ],
  stateHooks: [
    { attribute: "[data-resolved]", on: "Discussion", meaning: "The thread is resolved." },
    {
      attribute: "[data-open]",
      on: "Discussion, DiscussionTrigger, DiscussionReplies",
      meaning: "The replies show.",
    },
  ],
  form: "Discussion creates no form values. Put a Composer in DiscussionReplies to collect a reply.",
  accessibility: [
    "Name each Discussion after what it is about, such as the quoted words, so threads can be told apart.",
    "Resolve and Reopen replace each other, and focus moves from one to the other.",
    "Inside DiscussionList, a focused thread that leaves hands focus to the next one, then to the list.",
    "New replies are not announced by default, because a busy thread would interrupt the reader.",
    "Show each comment's author and time as text.",
  ],
  related: ["text-review", "composer", "edit-review", "image-review"],
});
