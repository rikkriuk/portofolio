import type React from "react";

export function renderTextWithUlineAndChars(
  text: string,
  ulineClass = "uline",
  charClass = "ch",
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /==(.+?)==/g;
  let lastIndex = 0;
  let segmentIndex = 0;
  let match: RegExpExecArray | null;

  const pushChars = (str: string, keyPrefix: string) =>
    Array.from(str).map((ch, idx) => (
      <span key={`${keyPrefix}-${idx}`} className={charClass}>
        {ch}
      </span>
    ));

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        ...pushChars(text.slice(lastIndex, match.index), `txt-${segmentIndex++}`),
      );
    }
    nodes.push(
      <span key={`ul-${segmentIndex++}`} className={ulineClass}>
        {pushChars(match[1], `ulc-${segmentIndex}`)}
      </span>,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(...pushChars(text.slice(lastIndex), `txt-${segmentIndex}`));
  }

  return nodes;
}
