import { page } from "vitest/browser";
import { describeApg } from "../../test/apg/harness.js";
import { button } from "../../test/apg/patterns/button.js";
import {
  ToolCall,
  ToolCallApprove,
  ToolCallDecision,
  ToolCallDeny,
  ToolCallTitle,
} from "../index.js";

const ui = (
  <ToolCall status="approval">
    <ToolCallTitle>Publish three pages</ToolCallTitle>
    <ToolCallDecision>
      <ToolCallDeny>Deny</ToolCallDeny>
      <ToolCallApprove>Approve</ToolCallApprove>
    </ToolCallDecision>
  </ToolCall>
);

describeApg("ToolCallApprove", button, {
  ui,
  subject: { button: page.getByRole("button", { name: "Approve" }) },
});

describeApg("ToolCallDeny", button, {
  ui,
  subject: { button: page.getByRole("button", { name: "Deny" }) },
});
