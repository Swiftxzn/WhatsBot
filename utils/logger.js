/**
 * WhatsBot - WhatsApp Bot with AI
 * Copyright (C) 2024 Swiftxzn
 * GNU Affero General Public License v3.0
 */

const util = require("util");

const useColors =
  !process.env.NO_COLOR &&
  process.stdout.isTTY &&
  process.env.TERM !== "dumb";

const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
  gray: "\x1b[90m",
};

const levelColors = {
  INFO: colors.cyan,
  OK: colors.green,
  WARN: colors.yellow,
  ERROR: colors.red,
  DEBUG: colors.magenta,
  START: colors.green,
  STOP: colors.yellow,
  RESTART: colors.yellow,
  QR: colors.blue,
  MSG: colors.cyan,
  CMD: colors.magenta,
  AI: colors.magenta,
  STICKER: colors.magenta,
  GAME: colors.cyan,
  CONFIG: colors.blue,
  LOCK: colors.yellow,
};

const symbols = {
  INFO: "ℹ",
  OK: "✓",
  WARN: "⚠",
  ERROR: "✗",
  DEBUG: "›",
  START: "▶",
  STOP: "■",
  RESTART: "⟳",
  QR: "█",
  MSG: "✉",
  CMD: "⌘",
  AI: "🤖",
  STICKER: "🎨",
  GAME: "🎮",
  CONFIG: "⚙",
  LOCK: "🔒",
};

let whatsappClient = null;
let logsGroupId = null;
let logsQueue = [];
let isProcessingQueue = false;
const QUEUE_DELAY = 800;
const MAX_QUEUE_SIZE = 50;

function paint(color, text) {
  return useColors ? `${color}${text}${colors.reset}` : String(text);
}

function timestamp() {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatValue(value) {
  if (typeof value === "string") return value;
  if (value instanceof Error) {
    return value.stack || `${value.name}: ${value.message}`;
  }
  if (value === undefined) return "undefined";
  if (value === null || typeof value !== "object") return String(value);

  return util.inspect(value, {
    depth: 3,
    colors: false,
    compact: true,
    maxArrayLength: 20,
    breakLength: 100,
  });
}

function formatIdentity(value) {
  if (!value) return "origem desconhecida";

  const identity = String(value);
  const suffix = identity.match(/@[\w.-]+$/)?.[0] || "";
  const digits = identity.replace(/\D/g, "");
  if (digits.length < 5) return suffix ? `contato${suffix}` : "contato";

  return `•••${digits.slice(-4)}${suffix}`;
}

function formatTerminal(level, parts) {
  const color = levelColors[level] || colors.cyan;
  const symbol = symbols[level] || "•";
  const label = paint(color, paint(colors.bold, ` ${symbol} ${level.padEnd(7)} `));
  const message = parts.map(formatValue).join(" ");
  return `${paint(colors.gray, `[${timestamp()}]`)}${label} ${message}`;
}

function formatWhatsApp(level, parts) {
  return `[${timestamp()}] *${level}* ${parts.map(formatValue).join(" ")}`;
}

async function sendToWhatsApp(text) {
  if (!whatsappClient || !logsGroupId) return false;

  try {
    await whatsappClient.sendMessage(logsGroupId, text);
    return true;
  } catch {
    return false;
  }
}

async function processQueue() {
  if (isProcessingQueue || logsQueue.length === 0) return;

  isProcessingQueue = true;
  try {
    while (logsQueue.length > 0 && whatsappClient && logsGroupId) {
      await sendToWhatsApp(logsQueue.shift());
      if (logsQueue.length > 0) {
        await new Promise((resolve) => setTimeout(resolve, QUEUE_DELAY));
      }
    }
  } finally {
    isProcessingQueue = false;
    if (logsQueue.length > 0 && whatsappClient && logsGroupId) {
      processQueue();
    }
  }
}

function queueWhatsApp(text) {
  if (!whatsappClient || !logsGroupId) return;

  if (logsQueue.length >= MAX_QUEUE_SIZE) logsQueue.shift();
  logsQueue.push(text);
  processQueue();
}

function write(level, ...parts) {
  const line = formatTerminal(level, parts);
  const output = level === "ERROR" ? console.error : console.log;
  output(line);
  queueWhatsApp(formatWhatsApp(level, parts));
}

async function findLogsGroup(client) {
  const chats = await client.getChats();
  return chats.find(
    (chat) =>
      chat.isGroup &&
      typeof chat.name === "string" &&
      chat.name.toLowerCase().includes("log"),
  );
}

function initWhatsAppLogger(client) {
  whatsappClient = client;

  client.on("group_join", async (notification) => {
    try {
      const chat = await notification.getChat();
      if (!chat.isGroup || !chat.name?.toLowerCase().includes("log")) return;

      logsGroupId = chat.id._serialized;
      write("INFO", `Grupo de logs conectado: "${chat.name}".`);
      await sendToWhatsApp(
        `[${timestamp()}] *LOGGER ATIVO*\n\nOs registros do bot serão enviados para este grupo.`,
      );
    } catch (error) {
      write("WARN", "Não foi possível identificar o grupo de logs.", error.message);
    }
  });

  setTimeout(async () => {
    try {
      const chats = await client.getChats();
      const chat = chats.find(
        (c) => c.isGroup && c.name?.toLowerCase().includes("log"),
      );
      if (!chat) return;

      logsGroupId = chat.id._serialized;
      write("INFO", `Grupo de logs encontrado: "${chat.name}".`);
      await sendToWhatsApp(
        `[${timestamp()}] *LOGGER ATIVO*\n\nO envio de registros foi retomado.`,
      );
    } catch (error) {
      write("DEBUG", "A busca inicial pelo grupo de logs falhou.", error.message);
    }
  }, 5000);
}

function separator(title = "") {
  const line = paint(colors.gray, "─".repeat(56));
  if (title) {
    console.log(`\n${line}\n${paint(colors.bold, `  ${title}`)}\n${line}\n`);
    queueWhatsApp(`[${timestamp()}] *${title}*`);
    return;
  }
  console.log(line);
}

function box(title, lines = [], color = colors.cyan) {
  const content = Array.isArray(lines) ? lines.map(formatValue) : [formatValue(lines)];
  const width = Math.max(
    24,
    title.length,
    ...content.map((line) => line.length),
  );
  const rule = "─".repeat(width + 4);
  const border = (text) => paint(color, text);

  console.log(`\n${border(`┌${rule}┐`)}`);
  console.log(`${border("│")}  ${paint(colors.bold, title.padEnd(width))}  ${border("│")}`);
  console.log(`${border(`├${rule}┤`)}`);
  for (const line of content) {
    console.log(`${border("│")}  ${line.padEnd(width)}  ${border("│")}`);
  }
  console.log(`${border(`└${rule}┘`)}\n`);
  queueWhatsApp(formatWhatsApp("INFO", [`${title}\n${content.join("\n")}`]));
}

const log = {
  info: (...args) => write("INFO", ...args),
  success: (...args) => write("OK", ...args),
  warn: (...args) => write("WARN", ...args),
  error: (...args) => write("ERROR", ...args),
  debug: (...args) => write("DEBUG", ...args),
  start: (...args) => write("START", ...args),
  stop: (...args) => write("STOP", ...args),
  restart: (...args) => write("RESTART", ...args),
  qr: (...args) => write("QR", ...args),

  // Mensagem recebida com número formatado e conteúdo
  msg: (from, body = "", kind = "text") => {
    const identity = formatIdentity(from);
    const preview = body ? body.substring(0, 80) + (body.length > 80 ? "…" : "") : `[${kind}]`;
    write("MSG", identity, `→ ${preview}`);
  },

  // Comando executado
  cmd: (from, command) => {
    const identity = formatIdentity(from);
    write("CMD", identity, `/${command}`);
  },

  // IA processamento
  ai: (provider, model, text = "") => {
    const preview = text ? text.substring(0, 60) + (text.length > 60 ? "…" : "") : "resposta gerada";
    write("AI", `${provider}/${model}`, `→ ${preview}`);
  },

  sticker: (action) => write("STICKER", action),
  game: (name) => write("GAME", name),
  config: (key, value) => write("CONFIG", `${key}:`, value),
  lock: (action) => write("LOCK", action),
  separator,
  box,

  loading: (text) => {
    process.stdout.write(
      `${paint(colors.gray, `[${timestamp()}]`)} ${paint(colors.yellow, "›")} ${text}… `,
    );
  },

  loadingDone: (success = true) => {
    const label = success ? "concluído" : "falhou";
    const color = success ? colors.green : colors.red;
    process.stdout.write(`${paint(color, label)}\n`);
  },

  banner: (name, version, prefix) => {
    const title = `${name}  v${version}`;
    const width = Math.max(42, title.length + 6, `Prefixo: ${prefix}`.length + 6);
    const line = "═".repeat(width);
    const prefixPadding = " ".repeat(
      Math.max(0, width - 11 - String(prefix).length),
    );
    console.log(
      `\n${paint(colors.magenta, `╔${line}╗`)}\n` +
        `${paint(colors.magenta, "║")}  ${paint(colors.bold, title.padEnd(width - 2))}${paint(colors.magenta, "║")}\n` +
        `${paint(colors.magenta, "║")}  Prefixo: ${paint(colors.yellow, prefix)}${prefixPadding}${paint(colors.magenta, "║")}\n` +
        `${paint(colors.magenta, `╚${line}╝`)}\n`,
    );
    queueWhatsApp(
      `[${timestamp()}] *${name} v${version}*\nPrefixo: ${prefix}`,
    );
  },
};

log.initWhatsApp = initWhatsAppLogger;

module.exports = log;