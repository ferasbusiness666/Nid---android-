export type Selection = { start: number; end: number };
export type EditResult = { text: string; selection: Selection };

/**
 * Wraps the current selection in an inline marker (e.g. ** for bold).
 * - No selection: inserts markers around a placeholder and selects it.
 * - Already wrapped: unwraps (toggle off).
 */
export function wrapInline(
  text: string,
  sel: Selection,
  marker: string,
  placeholder = 'text'
): EditResult {
  const before = text.slice(0, sel.start);
  const selected = text.slice(sel.start, sel.end);
  const after = text.slice(sel.end);

  if (selected.length === 0) {
    const newText = before + marker + placeholder + marker + after;
    const start = sel.start + marker.length;
    return { text: newText, selection: { start, end: start + placeholder.length } };
  }

  // Toggle off if the markers already hug the selection.
  if (before.endsWith(marker) && after.startsWith(marker)) {
    const newText =
      before.slice(0, before.length - marker.length) + selected + after.slice(marker.length);
    const start = sel.start - marker.length;
    return { text: newText, selection: { start, end: start + selected.length } };
  }

  const newText = before + marker + selected + marker + after;
  return {
    text: newText,
    selection: { start: sel.start + marker.length, end: sel.end + marker.length },
  };
}

/**
 * Adds or removes a line prefix (e.g. "# ", "> ", "- ") for every line
 * touched by the selection.
 */
export function toggleLinePrefix(text: string, sel: Selection, prefix: string): EditResult {
  const lineStart = text.lastIndexOf('\n', Math.max(0, sel.start - 1)) + 1;
  let lineEnd = text.indexOf('\n', sel.end);
  if (lineEnd === -1) lineEnd = text.length;

  const segment = text.slice(lineStart, lineEnd);
  const lines = segment.split('\n');
  const allHave = lines.every((l) => l.startsWith(prefix));
  const newLines = lines.map((l) => (allHave ? l.slice(prefix.length) : prefix + l));
  const newSegment = newLines.join('\n');
  const newText = text.slice(0, lineStart) + newSegment + text.slice(lineEnd);
  const delta = newSegment.length - segment.length;

  return { text: newText, selection: { start: lineStart, end: sel.end + delta } };
}

/** Turns selected lines into a numbered list. */
export function numberedList(text: string, sel: Selection): EditResult {
  const lineStart = text.lastIndexOf('\n', Math.max(0, sel.start - 1)) + 1;
  let lineEnd = text.indexOf('\n', sel.end);
  if (lineEnd === -1) lineEnd = text.length;

  const segment = text.slice(lineStart, lineEnd);
  const lines = segment.split('\n');
  const numberedPattern = /^\d+\.\s/;
  const allNumbered = lines.every((l) => numberedPattern.test(l));
  const newLines = lines.map((l, i) =>
    allNumbered ? l.replace(numberedPattern, '') : `${i + 1}. ${l}`
  );
  const newSegment = newLines.join('\n');
  const newText = text.slice(0, lineStart) + newSegment + text.slice(lineEnd);
  const delta = newSegment.length - segment.length;

  return { text: newText, selection: { start: lineStart, end: sel.end + delta } };
}

/** Inserts a markdown link, selecting the URL placeholder. */
export function insertLink(text: string, sel: Selection): EditResult {
  const before = text.slice(0, sel.start);
  const selected = text.slice(sel.start, sel.end) || 'text';
  const after = text.slice(sel.end);
  const snippet = `[${selected}](url)`;
  const newText = before + snippet + after;
  const urlStart = before.length + selected.length + 3; // "[" + text + "]("
  return { text: newText, selection: { start: urlStart, end: urlStart + 3 } };
}

/** Inserts a fenced code block around the selection (or a placeholder). */
export function insertCodeBlock(text: string, sel: Selection): EditResult {
  const before = text.slice(0, sel.start);
  const selected = text.slice(sel.start, sel.end);
  const after = text.slice(sel.end);
  const pre = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
  const body = selected || 'code';
  const snippet = `${pre}\`\`\`\n${body}\n\`\`\`\n`;
  const newText = before + snippet + after;
  const start = before.length + pre.length + 4; // pre + "```\n"
  return { text: newText, selection: { start, end: start + body.length } };
}
