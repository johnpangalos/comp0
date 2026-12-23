import { page } from "vitest/browser";
import { describeApg } from "../../test/apg/harness.js";
import { disclosure } from "../../test/apg/patterns/disclosure.js";
import { Discussion, DiscussionReplies, DiscussionTrigger } from "../index.js";

describeApg("DiscussionTrigger", disclosure, {
  ui: (
    <Discussion aria-label="On the wind" defaultOpen={false}>
      <DiscussionTrigger>Two replies</DiscussionTrigger>
      <DiscussionReplies as="section" aria-label="Replies">
        <p>Agreed.</p>
      </DiscussionReplies>
    </Discussion>
  ),
  subject: {
    button: page.getByRole("button", { name: "Two replies" }),
    content: page.getByRole("region", { name: "Replies" }),
  },
});
