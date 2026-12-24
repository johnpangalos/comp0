/**
 * What NVDA says, as patterns. Each scenario names the term it expects ("checked", "a tab")
 * and the reader's phrases supply the wording, so another reader can be added with its own
 * `Phrases` and the same scenarios.
 */
export type Term = string | RegExp;

export type Phrases = {
  button: RegExp;
  /** A button that opens a listbox or menu (`aria-haspopup`). */
  popupButton: RegExp;
  /** A popup button or combobox while its popup is closed. */
  popupClosed: RegExp;
  comboBox: RegExp;
  /** An option in an open listbox: its role, selection, or position. */
  option: RegExp;
  checkbox: RegExp;
  checked: RegExp;
  unchecked: RegExp;
  tab: RegExp;
  selected: RegExp;
  notSelected: RegExp;
  row: RegExp;
  /** A tree item: its role, level, or position. */
  treeItem: RegExp;
  expanded: RegExp;
  collapsed: RegExp;
  dialog: RegExp;
  /**
   * A menu item: its role or the menu. NVDA speaks neither for an item in a labelled group
   * ("Document, grouping. Rename, 1 of 3"), so its position counts there.
   */
  menuItem: RegExp;
  /** A menubar item that opens a menu. */
  subMenu: RegExp;
  radio: RegExp;
  switch: RegExp;
  on: RegExp;
  off: RegExp;
  slider: RegExp;
  spinButton: RegExp;
  pressed: RegExp;
  notPressed: RegExp;
  toolbar: RegExp;
  invalid: RegExp;
};

// The lookbehinds rule out NVDA's "not checked" and "not selected".
const checked = /(?<!\bnot )\bchecked\b/i;
const selected = /(?<!\bnot )\bselected\b/i;
const expanded = /\bexpanded\b/i;
const collapsed = /\bcollapsed\b/i;

export const nvdaPhrases: Phrases = {
  button: /\bbutton\b/i,
  popupButton: /\bbutton\b|\bcombo box\b/i,
  popupClosed: collapsed,
  comboBox: /\bcombo box\b/i,
  option: /\bselected\b|\b\d+ of \d+\b|\boption\b|\blist\b/i,
  checkbox: /\bcheck box\b/i,
  checked,
  unchecked: /\bnot checked\b/i,
  tab: /\btab\b/i,
  selected,
  notSelected: /\bnot selected\b/i,
  row: /\brow\b/i,
  treeItem: /\btree view item\b|\blevel \d+\b|\b\d+ of \d+\b/i,
  expanded,
  collapsed,
  dialog: /\bdialog\b/i,
  subMenu: /\bsub ?menu\b/i,
  menuItem: /\bmenu\b|\b\d+ of \d+\b/i,
  radio: /\bradio button\b/i,
  switch: /\bswitch\b/i,
  on: /\bon\b/i,
  off: /\boff\b/i,
  slider: /\bslider\b/i,
  spinButton: /\bspin button\b/i,
  pressed: /(?<!\bnot )\bpressed\b/i,
  notPressed: /\bnot pressed\b/i,
  toolbar: /\btool ?bar\b/i,
  invalid: /\binvalid entry\b/i,
};

function contains(text: string, term: Term) {
  if (typeof term === "string") return text.toLowerCase().includes(term.toLowerCase());
  return term.test(text);
}

/**
 * Whether one utterance, or two consecutive ones, contains every term. Readers split one
 * announcement across utterances ("Size  Medium", then "button  collapsed"), so a pair counts;
 * anything further apart is a different announcement.
 */
export function heard(utterances: readonly string[], terms: readonly Term[]) {
  const spoken = utterances.map((utterance) => utterance.trim()).filter(Boolean);
  const windows = [...spoken];
  for (let index = 0; index + 1 < spoken.length; index++) {
    windows.push(`${spoken[index]} ${spoken[index + 1]}`);
  }
  return windows.some((window) => terms.every((term) => contains(window, term)));
}
