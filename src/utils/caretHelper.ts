export type CaretDirection = 'left' | 'right' | 'up' | 'down';

export function computeMovedCaret(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  direction: CaretDirection,
  isSingleLine: boolean
): number {
  if (direction === 'left') {
    if (selectionStart !== selectionEnd) return selectionStart;
    return Math.max(0, selectionStart - 1);
  }
  if (direction === 'right') {
    if (selectionStart !== selectionEnd) return selectionEnd;
    return Math.min(text.length, selectionEnd + 1);
  }

  if (isSingleLine) {
    return direction === 'up' ? 0 : text.length;
  }

  // Multi-line Up / Down caret navigation preserving column offset
  const pos = direction === 'up' ? selectionStart : selectionEnd;
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
  const col = pos - lineStart;

  if (direction === 'up') {
    if (lineStart === 0) return 0; // Already on first line
    const prevLineEnd = lineStart - 1;
    const prevLineStart = text.lastIndexOf('\n', prevLineEnd - 1) + 1;
    const prevLineLen = prevLineEnd - prevLineStart;
    return prevLineStart + Math.min(col, prevLineLen);
  }

  // direction === 'down'
  const nextNewline = text.indexOf('\n', pos);
  if (nextNewline === -1) return text.length; // Already on last line
  const nextLineStart = nextNewline + 1;
  const afterNextNewline = text.indexOf('\n', nextLineStart);
  const nextLineEnd = afterNextNewline === -1 ? text.length : afterNextNewline;
  const nextLineLen = nextLineEnd - nextLineStart;
  return nextLineStart + Math.min(col, nextLineLen);
}
