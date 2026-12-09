const MIN_WIDTH = 42;
const MAX_WIDTH = 48;

function characterLength(value) {
  return Array.from(value).length;
}

function wrapText(value, width) {
  const text = String(value);
  const indent = text.match(/^\s*/u)?.[0] || "";
  const words = text.trim().split(/\s+/u).filter(Boolean);
  if (words.length === 0) return [""];

  const result = [];
  const continuationIndent = indent || "  ";
  let current = indent;

  for (const word of words) {
    const currentLength = characterLength(current);
    const wordLength = characterLength(word);
    const separatorLength = current.trim() ? 1 : 0;
    const available = width - currentLength;

    if (wordLength + separatorLength <= available) {
      current += `${separatorLength ? " " : ""}${word}`;
      continue;
    }

    if (current.trim()) result.push(current);
    current = continuationIndent;

    let remaining = Array.from(word);
    while (remaining.length > width - characterLength(current)) {
      const chunkSize = Math.max(1, width - characterLength(current));
      result.push(current + remaining.splice(0, chunkSize).join(""));
      current = continuationIndent;
    }
    current += remaining.join("");
  }

  if (current.trim()) result.push(current);
  return result;
}

function formatWhatsAppBox(title, lines, options = {}) {
  const requestedWidth = options.width || MAX_WIDTH;
  const sourceLines = [String(title), ...lines.map((line) => {
    if (line && typeof line === "object" && "section" in line) {
      return String(line.section);
    }
    return String(line ?? "");
  })];
  const longestLine = Math.max(
    0,
    ...sourceLines.flatMap((line) => line.split(/\r?\n/u))
      .map((line) => characterLength(line.trim())),
  );
  const width = Math.max(
    MIN_WIDTH,
    Math.min(MAX_WIDTH, requestedWidth, longestLine),
  );
  const rule = "═".repeat(width + 2);
  const row = (text) =>
    `║ ${text}${" ".repeat(Math.max(0, width - characterLength(text)))} ║`;

  const sectionRow = (label) => {
    const text = ` ${label.toUpperCase()} `;
    const remaining = Math.max(0, width + 2 - characterLength(text));
    const left = Math.floor(remaining / 2);
    const right = remaining - left;
    return `╟${"─".repeat(left)}${text}${"─".repeat(right)}╢`;
  };

  const body = [];
  for (const line of lines) {
    if (line && typeof line === "object" && "section" in line) {
      const label = String(line.section);
      if (characterLength(label) <= width) {
        body.push(sectionRow(label));
      } else {
        body.push(...wrapText(label, width).map(row));
      }
      continue;
    }

    for (const part of String(line ?? "").split(/\r?\n/u)) {
      body.push(...wrapText(part, width).map(row));
    }
  }

  const framed = [
    `╔${rule}╗`,
    ...String(title)
      .split(/\r?\n/u)
      .flatMap((line) => wrapText(line, width).map(row)),
    `╠${rule}╣`,
    ...body,
    `╚${rule}╝`,
  ];

  return `\`\`\`\n${framed.join("\n")}\n\`\`\``;
}

module.exports = formatWhatsAppBox;
