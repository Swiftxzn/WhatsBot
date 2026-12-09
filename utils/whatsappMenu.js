function cleanText(value) {
  return String(value ?? "")
    .replace(/\uF8FF/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function renderItem(item) {
  if (typeof item === "string") return `• ${cleanText(item)}`;
  if (!item || typeof item !== "object") return `• ${cleanText(item)}`;

  if ("command" in item) {
    const description = item.description ? ` — ${cleanText(item.description)}` : "";
    return `• *${cleanText(item.command)}*${description}`;
  }

  if ("status" in item && "name" in item) {
    const detail = item.detail ? ` — ${cleanText(item.detail)}` : "";
    return `• ${cleanText(item.status)} *${cleanText(item.name)}*${detail}`;
  }

  if ("label" in item && "value" in item) {
    return `• *${cleanText(item.label)}:* ${cleanText(item.value)}`;
  }

  if ("note" in item) return `_${cleanText(item.note)}_`;
  if ("text" in item) return cleanText(item.text);
  return `• ${cleanText(item)}`;
}

function formatWhatsAppMenu(title, sections, options = {}) {
  const lines = [`*${cleanText(title)}*`];
  const subtitle = cleanText(options.subtitle);
  if (subtitle) lines.push(`_${subtitle}_`);

  for (const section of sections) {
    if (!section || !section.title) continue;

    lines.push("", `> *${cleanText(section.title).toUpperCase()}*`);
    for (const item of section.items || []) {
      lines.push(renderItem(item));
    }
  }

  return lines.join("\n");
}

module.exports = formatWhatsAppMenu;
