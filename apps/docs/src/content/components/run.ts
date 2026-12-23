import { component, p, prop } from "../define.js";

export default component({
  slug: "run",
  title: "Run",
  group: "navigation",
  summary: "Live progress of a task someone else is doing, step by step.",
  analogy: "Like a departures board: it changes on its own, and you only read it.",
  whenToUse:
    "Use it for an agent's plan, a deployment, or an import. For steps the person moves through use Steps, and for a single amount use Progress Bar.",
  steps: {
    main: "Render Run with the status of the whole task and name it.",
    supporting: "Add a RunSummary line and a RunList with one RunStep per step.",
    behavior:
      "Update the statuses as work happens. RunSummary announces at a steady pace, and at once when the task ends.",
    code: '<Run aria-label="Release" status="running">\n  <RunSummary>1 of 3 done, running tests</RunSummary>\n  <RunList>\n    <RunStep status="complete">Build, done</RunStep>\n    <RunStep status="running">Test, running</RunStep>\n    <RunStep status="pending">Publish, waiting</RunStep>\n  </RunList>\n</Run>;',
  },
  imports: ["Run", "RunList", "RunStep", "RunSummary"],
  snippet:
    '<Run aria-label="Release" status="running"><RunSummary>1 of 2 done</RunSummary><RunList><RunStep status="complete">Build, done</RunStep><RunStep status="running">Test, running</RunStep></RunList></Run>',
  parts: [
    p("Run", "root", "Group for the whole task.", true, false, [
      prop(
        "status",
        '"running" | "complete" | "error" | "stopped"',
        "Where the whole task stands.",
      ),
      prop("as", "ElementType", "Renders another element in place of the div."),
    ]),
    p(
      "RunSummary",
      "feedback",
      "One line about the task, announced at a steady pace.",
      true,
      true,
      [prop("pace", "number", "Least milliseconds between two announcements. Defaults to 5000.")],
    ),
    p("RunList", "region", "Native ordered list. Nest one in a RunStep for its sub-steps."),
    p("RunStep", "item", "One step.", true, false, [
      prop(
        "status",
        '"pending" | "running" | "complete" | "error" | "skipped"',
        "Where the step stands; exposed as data-status.",
      ),
    ]),
  ],
  keyboard: [],
  stateHooks: [
    {
      attribute: "[data-status]",
      on: "Run, RunSummary, RunStep",
      meaning: "The status of the task or the step.",
    },
  ],
  form: "Run creates no form values.",
  accessibility: [
    "Name Run with aria-label or aria-labelledby.",
    "Say each step's status in words. An icon or a color alone tells some people nothing.",
    "Only RunSummary is announced. Steps change silently, so a fast task does not flood a screen reader.",
    "Write the summary so it makes sense alone, such as “2 of 5 done, running tests”.",
  ],
  related: ["tool-call", "steps", "progress-bar", "timeline"],
});
