import { FileTrigger, type FileTriggerProps } from "../file-trigger/FileTrigger.js";
import { useComposerContext } from "./composer-shared.js";

export type ComposerAttachProps = Omit<FileTriggerProps, "accept">;

/** Opens the file picker and hands the files to the Composer's `onAttach`. */
export function ComposerAttach({ disabled, onChange, ...props }: ComposerAttachProps) {
  const composer = useComposerContext("ComposerAttach");
  return (
    <FileTrigger
      multiple
      {...props}
      accept={composer.accept}
      disabled={Boolean(disabled) || composer.disabled}
      onChange={(event) => {
        onChange?.(event);
        if (event.defaultPrevented) return;
        const input = event.currentTarget;
        composer.attach([...(input.files ?? [])]);
        // Clear it, so picking the same file again is still a change.
        input.value = "";
      }}
    />
  );
}
