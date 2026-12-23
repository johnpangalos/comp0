import { dataAttr } from "@comp0/core";
import { useState, type ComponentProps, type DragEvent } from "react";
import { acceptedFileTypes, acceptsFile } from "../internal/accept-files.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

type DragStatus = "accepted" | "pending" | "rejected";

function dragStatus(data: DataTransfer, accept: readonly string[]): DragStatus {
  const files = [...data.files];
  if (files.length > 0) {
    return files.every((file) => acceptsFile(file, accept)) ? "accepted" : "rejected";
  }
  if (accept.length === 0) return "accepted";

  // During an external drag the data store exposes file types, but withholds filenames.
  const items = [...data.items].filter((item) => item.kind === "file");
  const acceptsExtension = accept.some((type) => type.startsWith("."));
  let status: DragStatus = items.length > 0 ? "accepted" : "pending";
  for (const item of items) {
    if (item.type && acceptsFile({ name: "", type: item.type }, accept)) continue;
    if (item.type && !acceptsExtension) return "rejected";
    status = "pending";
  }
  return status;
}

function containsFiles(event: DragEvent<HTMLDivElement>) {
  const { files, items, types } = event.dataTransfer;
  return (
    files.length > 0 ||
    [...types].includes("Files") ||
    [...items].some((item) => item.kind === "file")
  );
}

export type DropZoneProps = Omit<ComponentProps<"div">, "onDrop"> &
  AsProp & {
    /** Comma-separated MIME types, wildcards, or file extensions accepted by this drop zone. */
    accept?: string | undefined;
    disabled?: boolean | undefined;
    /** Receives files only when every dropped file matches accept. */
    onDrop?: ((files: File[]) => void) | undefined;
    /** Receives files when one or more dropped files do not match accept. */
    onDropRejected?: ((files: File[]) => void) | undefined;
  };

export function DropZone({
  as,
  accept,
  children,
  disabled: disabledProp,
  onDragEnter,
  onDragLeave,
  onDragOver,
  onDrop,
  onDropRejected,
  ...props
}: DropZoneProps) {
  const [dragDepth, setDragDepth] = useState(0);
  // "pending" also covers the idle zone; every consumer is gated on `active`.
  const [status, setStatus] = useState<DragStatus>("pending");
  const acceptedTypes = acceptedFileTypes(accept);
  const disabled = Boolean(disabledProp);
  const active = dragDepth > 0;

  const clearDragState = () => {
    setDragDepth(0);
    setStatus("pending");
  };

  const Part = partElement(as, "div");
  return (
    <Part
      {...props}
      aria-disabled={disabled || undefined}
      data-comp0="drop-zone"
      data-drop-target={dataAttr(active)}
      data-accept={dataAttr(active && status === "accepted")}
      data-reject={dataAttr(active && status === "rejected")}
      data-disabled={dataAttr(disabled)}
      onDragEnter={(event: DragEvent<HTMLDivElement>) => {
        onDragEnter?.(event);
        if (event.defaultPrevented || disabled || !containsFiles(event)) return;

        event.preventDefault();
        setDragDepth((depth) => depth + 1);
        setStatus(dragStatus(event.dataTransfer, acceptedTypes));
      }}
      onDragLeave={(event: DragEvent<HTMLDivElement>) => {
        onDragLeave?.(event);
        if (event.defaultPrevented || disabled || !containsFiles(event)) return;

        setDragDepth((depth) => Math.max(0, depth - 1));
      }}
      onDragOver={(event: DragEvent<HTMLDivElement>) => {
        onDragOver?.(event);
        if (event.defaultPrevented || disabled || !containsFiles(event)) return;

        event.preventDefault();
        const nextStatus = dragStatus(event.dataTransfer, acceptedTypes);
        event.dataTransfer.dropEffect = nextStatus === "rejected" ? "none" : "copy";
        setStatus(nextStatus);
      }}
      onDrop={(event: DragEvent<HTMLDivElement>) => {
        if (disabled || !containsFiles(event)) return;

        event.preventDefault();
        const files = [...event.dataTransfer.files];
        const accepted = files.every((file) => acceptsFile(file, acceptedTypes));
        clearDragState();
        if (accepted) onDrop?.(files);
        else onDropRejected?.(files);
      }}
    >
      {children}
    </Part>
  );
}
