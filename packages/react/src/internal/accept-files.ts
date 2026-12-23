type FileLike = Pick<File, "name" | "type">;

/** The entries of an `accept` attribute, lower-cased. */
export function acceptedFileTypes(accept: string | undefined) {
  return (
    accept
      ?.split(",")
      .map((fileType) => fileType.trim().toLowerCase())
      .filter(Boolean) ?? []
  );
}

/** Whether a file matches parsed `accept` entries; an empty list accepts everything. */
export function acceptsFile(file: FileLike, accept: readonly string[]) {
  if (accept.length === 0) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some((acceptedType) => {
    if (acceptedType.startsWith(".")) return name.endsWith(acceptedType);
    if (acceptedType.endsWith("/*")) return type.startsWith(acceptedType.slice(0, -1));
    return type === acceptedType;
  });
}
