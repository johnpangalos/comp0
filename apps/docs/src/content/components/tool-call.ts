import { component, p, prop } from "../define.js";

export default component({
  slug: "tool-call",
  title: "Tool Call",
  group: "navigation",
  summary:
    "One action an agent wants to take, with its input, its result, and a person's decision.",
  analogy: "Like a work order that waits for a signature before anyone picks up a tool.",
  whenToUse:
    "Use it in an assistant's reply for each action the reader should be able to check or approve. For the model's thinking use Reasoning, and for a whole task with many steps use Run.",
  steps: {
    main: "Render one ToolCall per action and pass its status.",
    supporting:
      "Name it with ToolCallTitle, show what will run in ToolCallInput, and put the buttons in ToolCallDecision.",
    behavior:
      "Handle onApprove and onDeny. Return a promise while the decision is being sent, so it cannot be made twice.",
    code: '<ToolCall status={call.status} onApprove={approve} onDeny={deny}>\n  <ToolCallTitle>Publish three pages</ToolCallTitle>\n  <ToolCallState>{labels[call.status]}</ToolCallState>\n  <ToolCallInput>{call.pages.join(", ")}</ToolCallInput>\n  <ToolCallDecision>\n    <ToolCallDeny>Deny</ToolCallDeny>\n    <ToolCallApprove>Approve</ToolCallApprove>\n  </ToolCallDecision>\n  <ToolCallOutput>{call.result}</ToolCallOutput>\n</ToolCall>;',
  },
  imports: [
    "ToolCall",
    "ToolCallApprove",
    "ToolCallDecision",
    "ToolCallDeny",
    "ToolCallInput",
    "ToolCallOutput",
    "ToolCallState",
    "ToolCallTitle",
  ],
  snippet:
    '<ToolCall status="approval"><ToolCallTitle>Publish three pages</ToolCallTitle><ToolCallState>Needs your approval</ToolCallState><ToolCallInput>Charts, Messages, Tree</ToolCallInput><ToolCallDecision><ToolCallDeny>Deny</ToolCallDeny><ToolCallApprove>Approve</ToolCallApprove></ToolCallDecision><ToolCallOutput>Published</ToolCallOutput></ToolCall>',
  parts: [
    p("ToolCall", "root", "Group for one action, named by its title.", true, false, [
      prop(
        "status",
        '"streaming" | "approval" | "running" | "complete" | "error" | "denied"',
        "Where the call stands. Streaming means its input is still arriving; denied means it never ran.",
      ),
      prop(
        "onApprove / onDeny",
        "() => void | Promise<void>",
        "The person's decision. Both buttons are held until a returned promise settles.",
      ),
      prop("as", "ElementType", "Renders another element in place of the div."),
    ]),
    p("ToolCallTitle", "label", "What the agent wants to do. It names the call."),
    p("ToolCallState", "feedback", "The status in words, announced politely when it changes."),
    p("ToolCallInput", "region", "What will run or ran."),
    p("ToolCallDecision", "region", "Holds the buttons; renders only for approval.", true, true),
    p("ToolCallDeny", "trigger", "Refuses the call.", true, true),
    p("ToolCallApprove", "trigger", "Lets the call run.", true, true),
    p(
      "ToolCallOutput",
      "region",
      "The result or error; renders once the call is running.",
      true,
      true,
    ),
  ],
  keyboard: [
    { keys: ["Enter"], action: "Makes the focused decision." },
    { keys: ["Space"], action: "Makes the focused decision." },
  ],
  stateHooks: [
    {
      attribute: "[data-status]",
      on: "ToolCall, ToolCallState",
      meaning: "streaming, approval, running, complete, error, or denied.",
    },
    { attribute: "[data-busy]", on: "ToolCall", meaning: "The input is still arriving." },
    {
      attribute: "[data-pending]",
      on: "ToolCallApprove, ToolCallDeny",
      meaning: "This decision was made and is being sent.",
    },
  ],
  form: "ToolCall creates no form values.",
  accessibility: [
    "An approval that arrives never moves focus. ToolCallState announces it politely instead.",
    "The buttons leave once the decision lands, so focus moves to the call, where the outcome appears.",
    "While a decision is being sent the buttons are aria-disabled rather than disabled, which keeps focus on them.",
    "Each button is described by the title, so Approve makes sense on its own in a list of buttons.",
    "Render approvals from your own code. A model must never be able to draw an Approve button.",
  ],
  related: ["reasoning", "run", "message", "status"],
});
