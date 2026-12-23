// Which WCAG 2.2 A and AA criteria a component family has to answer for, beyond what a sweep of
// every page already fails on. The lists come from what the families' source does.
export const criteria = {
  "1.4.13":
    "Content on hover or focus: it can be dismissed with Escape, the pointer can move onto it, and it stays until dismissed",
  "2.1.4":
    "Character key shortcuts: a single letter, digit or punctuation key acts only while the component has focus",
  "2.2.1":
    "Timing adjustable: nothing the user needs disappears by itself without a way to stop or extend it",
  "2.2.2":
    "Pause, stop, hide: what moves, blinks or updates by itself for over five seconds can be paused",
  "2.5.1":
    "Pointer gestures: whatever takes a path or several fingers also works with single taps or clicks",
  "2.5.7": "Dragging movements: whatever dragging does, a single pointer can do without dragging",
  "3.2.1":
    "On focus: receiving focus changes no context (nothing submits, navigates or moves focus on)",
  "3.2.2": "On input: changing a value changes no context unless the user was told",
  "3.3.1":
    "Error identification: an invalid field is exposed as invalid and its error is described in text",
  "3.3.2": "Labels or instructions: the label and the description belong to the control",
  "3.3.8":
    "Accessible authentication: a password or a code can be pasted and filled in by a password manager",
  "4.1.3": "Status messages: a change that does not take focus is announced",
};

const lists = {
  "1.4.13":
    "chart citation color-field date-field link list-box menu menubar navigation-menu preview tooltip",
  "2.1.4":
    "accordion calendar chart combobox connect feed floating-panel grid-list inventory list-box map menu menubar navigation-menu number-field pin-input select table tabs tag-group tree tree-grid",
  "2.2.1":
    "carousel copy-button navigation-menu password-field preview run toast tooltip video-review",
  "2.2.2": "busy-region carousel live-cursors progress-bar reasoning run toast video-review",
  "2.5.1": "carousel color-picker connect drawer image-review map",
  "2.5.7":
    "color-picker connect drawer floating-panel grid-list image-review inventory live-cursors map range-slider resizer slider",
  "3.2.1":
    "autocomplete calendar carousel color-picker combobox date-field date-picker date-range-picker list-box menu navigation-menu number-field pin-input radio search-field select slider tabs tag-picker tree",
  "3.2.2":
    "autocomplete checkbox color-field color-picker combobox date-field date-picker date-range-picker file-trigger mention-field number-field password-field pin-input radio range-slider rating search-field select slider switch tag-picker text-area text-field",
  "3.3.1":
    "checkbox color-field color-picker combobox date-field date-picker date-range-picker field number-field password-field pin-input radio rating select tag-picker text-area text-field",
  "3.3.2":
    "checkbox color-field color-picker combobox composer date-field date-picker date-range-picker field file-trigger input-group mention-field number-field password-field pin-input radio range-slider rating search-field select slider switch tag-picker text-area text-field",
  "3.3.8": "password-field pin-input text-field",
  "4.1.3":
    "alert autocomplete busy-region calendar carousel character-count combobox comparison connect copy-button discussion error-summary feed field grid-list image-review inventory live-cursors messages messages-viewport number-field output password-field presence progress-bar run select status tag-group tag-picker toast tool-call",
};

export function applies(family) {
  return Object.keys(criteria).filter((id) => lists[id].split(" ").includes(family));
}
