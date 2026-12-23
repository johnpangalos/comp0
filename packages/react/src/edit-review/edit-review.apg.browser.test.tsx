import { page } from "vitest/browser";
import { describeApg } from "../../test/apg/harness.js";
import { button } from "../../test/apg/patterns/button.js";
import {
  diffEdits,
  EditReview,
  EditReviewAccept,
  EditReviewChange,
  EditReviewItem,
  EditReviewPassage,
  EditReviewReject,
} from "../index.js";

const text = "We left at six.";
const ui = (
  <EditReview text={text} edits={diffEdits(text, "We sailed at six.")}>
    <EditReviewPassage />
    <EditReviewItem value="edit-1">
      <EditReviewChange />
      <EditReviewReject>Keep</EditReviewReject>
      <EditReviewAccept>Accept</EditReviewAccept>
    </EditReviewItem>
  </EditReview>
);

describeApg("EditReviewAccept", button, {
  ui,
  subject: { button: page.getByRole("button", { name: "Accept" }) },
});

describeApg("EditReviewReject", button, {
  ui,
  subject: { button: page.getByRole("button", { name: "Keep" }) },
});
