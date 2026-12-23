/**
 * Case-insensitive "contains" filter for Autocomplete, TagPicker, and Combobox.
 * Spaces around the typed text are ignored, and empty text matches everything.
 */
export function containsText(textValue: string, inputValue: string) {
  return textValue.toLocaleLowerCase().includes(inputValue.trim().toLocaleLowerCase());
}
