/**
 * WhatsBot - Professional Logger System
 * Copyright (C) 2024 Swiftxzn (Enhanced)
 * GNU Affero General Public License v3.0
 */

const fs = require("fs");
const path = require("path");
const util = require("util");

// ============================================================================
// CONFIGURAÇÕES E CONSTANTES
// ============================================================================

const CONFIG = {
  saveToFile: true,
  logDir: path.join(process.cwd(), "logs"),
  logFilePrefix: "whatsbot",
  maxLogFiles: 5, // Máximo de arquivos de log a manter
  whatsappBatchDelay: 2500, // Agrupa logs a cada 2.5s para evitar ban/flood
  maxQueueSize: 100,
  ignoredInWhatsApp: ["DEBUG", "QR"], // Níveis que não poluem o grupo do WhatsApp
};

const useColors =
  !process.env.NO_COLOR &&
  process.stdout.isTTY &&
  process.env.TERM !== "dumb";

// Paleta ANSI moderna (inclui fundos para badges e tons suaves)
const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  italic: "\x1b[3m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

// Definição visual de cada nível de log
const LEVELS = {
  INFO: { text: ANSI.cyan },
  OK: { text: ANSI.green },
  WARN: { text: ANSI.yellow },
  ERROR: { text: ANSI.red },
  DEBUG: { text: ANSI.gray },
  START: { text: ANSI.green },
  STOP: { text: ANSI.red },
  RESTART: { text: ANSI.yellow },
  QR: { text: ANSI.blue },
  MSG: { text: ANSI.cyan },
  CMD: { text: ANSI.magenta },
  AI: { text: ANSI.magenta },
  STICKER: { text: ANSI.cyan },
  GAME: { text: ANSI.green },
  CONFIG: { text: ANSI.yellow },
  LOCK: { text: ANSI.yellow },
};

// ============================================================================
// ESTADO INTERNO E PERSISTÊNCIA
// ============================================================================

let whatsappClient = null;
let logsGroupId = null;
let logsQueue = [];
let batchTimer = null;
let isSendingBatch = false;
let currentLogFile = null; // Arquivo de log da sessão atual

// Garante que a pasta de logs exista e limpa logs antigos
if (CONFIG.saveToFile) {
  try {
    if (!fs.existsSync(CONFIG.logDir)) {
      fs.mkdirSync(CONFIG.logDir, { recursive: true });
    }
    // Gera nome do arquivo com timestamp da sessão
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_");
    currentLogFile = path.join(CONFIG.logDir, `${CONFIG.logFilePrefix}_${timestamp}.log`);
    // Limpa logs antigos mantendo apenas os últimos N
    cleanupOldLogs();
  } catch {
    CONFIG.saveToFile = false;
  }
}

/**
 * Remove arquivos de log antigos, mantendo apenas os mais recentes
 */
function cleanupOldLogs() {
  try {
    const files = fs.readdirSync(CONFIG.logDir)
      .filter(f => f.startsWith(`${CONFIG.logFilePrefix}_`) && f.endsWith(".log"))
      .map(f => ({
        name: f,
        path: path.join(CONFIG.logDir, f),
        time: fs.statSync(path.join(CONFIG.logDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time); // Mais recentes primeiro

    // Remove arquivos além do limite
    if (files.length > CONFIG.maxLogFiles) {
      for (let i = CONFIG.maxLogFiles; i < files.length; i++) {
        fs.unlinkSync(files[i].path);
      }
    }
  } catch {
    // Silencia erros de limpeza
  }
}

// ============================================================================
// FUNÇÕES UTILITÁRIAS
// ============================================================================

function paint(style, text) {
  return useColors ? `${style}${text}${ANSI.reset}` : String(text);
}

// Remove códigos ANSI para medir largura real do texto ou salvar em arquivo
function stripAnsi(str) {
  return String(str).replace(/\x1b\[[0-9;]*m/g, "");
}

function getTimestamp(includeDate = false) {
  const now = new Date();
  const time = now.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  if (!includeDate) return time;

  const date = now.toLocaleDateString("pt-BR");
  return `${date} ${time}`;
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
    colors: useColors,
    compact: true,
    maxArrayLength: 15,
    breakLength: 90,
  });
}

function formatIdentity(value) {
  if (!value) return "desconhecido";
  return String(value);
}

function writeToFile(plainLine) {
  if (!CONFIG.saveToFile || !currentLogFile) return;
  try {
    fs.appendFileSync(currentLogFile, `${plainLine}\n`, "utf8");
  } catch {
    // Silencia erros de I/O para não travar o bot
  }
}

// ============================================================================
// MOTOR DE FORMATAÇÃO E SAÍDA
// ============================================================================

function formatTerminalLine(level, parts) {
  const spec = LEVELS[level] || LEVELS.INFO;
  const time = paint(ANSI.gray, `[${getTimestamp()}]`);
  const badge = paint(`${ANSI.bold}${spec.text}`, `[${level}]`);
  const message = parts.map(formatValue).join(" ");

  return `${time} ${badge} ${paint(ANSI.dim, "│")} ${message}`;
}

function formatWhatsAppLine(level, parts) {
  const cleanMessage = stripAnsi(parts.map(formatValue).join(" "));
  return `[${getTimestamp()}] [${level}] ${cleanMessage}`;
}

async function flushWhatsAppQueue() {
  if (isSendingBatch || logsQueue.length === 0 || !whatsappClient || !logsGroupId) {
    return;
  }

  isSendingBatch = true;
  const batch = logsQueue.splice(0, 15); // Envia até 15 linhas agrupadas por vez
  const payload = batch.join("\n");

  try {
    await whatsappClient.sendMessage(logsGroupId, payload);
  } catch {
    // Ignora falhas de rede pontuais
  } finally {
    isSendingBatch = false;
    if (logsQueue.length > 0) {
      scheduleBatch();
    }
  }
}

function scheduleBatch() {
  if (batchTimer) return;
  batchTimer = setTimeout(() => {
    batchTimer = null;
    flushWhatsAppQueue();
  }, CONFIG.whatsappBatchDelay);
}

function queueWhatsApp(level, text) {
  if (!whatsappClient || !logsGroupId) return;
  if (CONFIG.ignoredInWhatsApp.includes(level)) return;

  if (logsQueue.length >= CONFIG.maxQueueSize) {
    logsQueue.shift();
  }
  logsQueue.push(text);
  scheduleBatch();
}

function write(level, ...parts) {
  const terminalLine = formatTerminalLine(level, parts);
  const output = level === "ERROR" ? console.error : console.log;
  output(terminalLine);

  const plainMessage = stripAnsi(parts.map(formatValue).join(" "));
  writeToFile(`[${getTimestamp(true)}] [${level}] ${plainMessage}`);

  queueWhatsApp(level, formatWhatsAppLine(level, parts));
}

// ============================================================================
// INTEGRAÇÃO COM WHATSAPP (GRUPO DE LOGS)
// ============================================================================

async function connectToLogsGroup(client, chat, isNewJoin = false) {
  if (!chat || !chat.isGroup || !chat.name?.toLowerCase().includes("log")) return false;

  logsGroupId = chat.id._serialized;
  write("INFO", `Grupo de logs conectado: ${paint(ANSI.bold, `"${chat.name}"`)}`);

  const statusText = isNewJoin
    ? `[${getTimestamp(true)}] [LOGGER] Conectado\n\nEste grupo receberá os eventos do bot.`
    : `[${getTimestamp(true)}] [LOGGER] Monitoramento retomado.`;

  try {
    await client.sendMessage(logsGroupId, statusText);
  } catch {
    // Ignora se ainda estiver sincronizando
  }
  return true;
}

function initWhatsAppLogger(client) {
  whatsappClient = client;

  client.on("group_join", async (notification) => {
    try {
      const chat = await notification.getChat();
      await connectToLogsGroup(client, chat, true);
    } catch (error) {
      write("WARN", "Falha ao verificar novo grupo para logs:", error.message);
    }
  });

  setTimeout(async () => {
    try {
      const chats = await client.getChats();
      const logChat = chats.find(
        (c) => c.isGroup && typeof c.name === "string" && c.name.toLowerCase().includes("log")
      );
      if (logChat) {
        await connectToLogsGroup(client, logChat, false);
      }
    } catch (error) {
      write("DEBUG", "Busca automática pelo grupo de logs falhou:", error.message);
    }
  }, 5000);
}

// ============================================================================
// ELEMENTOS VISUAIS (SEPARADORES, CAIXAS E BANNER)
// ============================================================================

function separator(title = "") {
  const lineChar = "─";
  if (!title) {
    console.log(paint(ANSI.gray, lineChar.repeat(64)));
    return;
  }

  const cleanTitle = ` ${title.toUpperCase()} `;
  const width = Math.max(64, cleanTitle.length + 8);
  const sideLen = Math.floor((width - cleanTitle.length) / 2);
  const left = paint(ANSI.gray, lineChar.repeat(sideLen));
  const right = paint(ANSI.gray, lineChar.repeat(width - sideLen - cleanTitle.length));

  console.log(`\n${left}${paint(`${ANSI.bold}${ANSI.cyan}`, cleanTitle)}${right}\n`);
  queueWhatsApp(
    "INFO",
    formatWhatsAppLine("INFO", [`─── ${title.toUpperCase()} ───`]),
  );
}

function box(title, lines = [], color = ANSI.cyan) {
  const rawLines = Array.isArray(lines) ? lines.map(formatValue) : [formatValue(lines)];
  const cleanTitle = stripAnsi(title);

  const maxContentWidth = Math.max(
    36,
    cleanTitle.length,
    ...rawLines.map((l) => stripAnsi(l).length)
  );

  const horizontal = "─".repeat(maxContentWidth + 4);
  const border = (str) => paint(color, str);

  console.log(`\n${border(`╭${horizontal}╮`)}`);
  const titlePad = " ".repeat(maxContentWidth - cleanTitle.length);
  console.log(`${border("│")}  ${paint(ANSI.bold, title)}${titlePad}  ${border("│")}`);
  console.log(`${border(`├${horizontal}┤`)}`);

  for (const line of rawLines) {
    const visibleLen = stripAnsi(line).length;
    const pad = " ".repeat(Math.max(0, maxContentWidth - visibleLen));
    console.log(`${border("│")}  ${line}${pad}  ${border("│")}`);
  }

  console.log(`${border(`╰${horizontal}╯`)}\n`);

  const cleanBody = rawLines.map(stripAnsi).join("\n");
  queueWhatsApp(
    "INFO",
    `[${getTimestamp()}] [INFO] ${cleanTitle}\n\`\`\`\n${cleanBody}\n\`\`\``,
  );
}

// ============================================================================
// API PÚBLICA DO LOGGER
// ============================================================================

const log = {
  info:    (...args) => write("INFO", ...args),
  success: (...args) => write("OK", ...args),
  warn:    (...args) => write("WARN", ...args),
  error:   (...args) => write("ERROR", ...args),
  debug:   (...args) => write("DEBUG", ...args),
  start:   (...args) => write("START", ...args),
  stop:    (...args) => write("STOP", ...args),
  restart: (...args) => write("RESTART", ...args),
  qr:      (...args) => write("QR", ...args),

  msg: (from, body = "", kind = "text") => {
    const identity = paint(ANSI.cyan, formatIdentity(from));
    const cleanBody = body ? body.replace(/\n/g, " ") : "";
    const preview = cleanBody
      ? cleanBody.substring(0, 75) + (cleanBody.length > 75 ? "…" : "")
      : paint(ANSI.italic + ANSI.gray, `[mídia: ${kind}]`);

    write("MSG", `${identity} ${paint(ANSI.gray, "➜")} ${preview}`);
  },

  cmd: (from, command) => {
    const identity = paint(ANSI.magenta, formatIdentity(from));
    const cmdStyled = paint(`${ANSI.bold}${ANSI.yellow}`, `/${command}`);
    write("CMD", `${identity} ${paint(ANSI.gray, "executou")} ${cmdStyled}`);
  },

  ai: (provider, model, text = "") => {
    const engine = paint(`${ANSI.bold}${ANSI.magenta}`, `${provider}/${model}`);
    const cleanText = text ? text.replace(/\n/g, " ") : "";
    const preview = cleanText
      ? cleanText.substring(0, 60) + (cleanText.length > 60 ? "…" : "")
      : paint(ANSI.gray, "resposta gerada");

    write("AI", `${engine} ${paint(ANSI.gray, "➜")} ${preview}`);
  },

  sticker: (action) => write("STICKER", action),
  game:    (name)   => write("GAME", `Partida iniciada: ${paint(ANSI.bold, name)}`),
  config:  (key, value) => write("CONFIG", `${paint(ANSI.bold, key)} ${paint(ANSI.gray, "=")} ${paint(ANSI.cyan, value)}`),
  lock:    (action) => write("LOCK", action),

  separator,
  box,

  loading: (text) => {
    process.stdout.write(
      `${paint(ANSI.gray, `[${getTimestamp()}]`)} ${paint(ANSI.yellow, "[WAIT]")} ${text}... `
    );
  },

  loadingDone: (success = true) => {
    const label = success
      ? paint(`${ANSI.bold}${ANSI.green}`, "[OK] concluído")
      : paint(`${ANSI.bold}${ANSI.red}`, "[ERROR] falhou");
    process.stdout.write(`${label}\n`);
  },

  banner: (name, version, prefix) => {
    const title = `${name.toUpperCase()} v${version}`;
    const subtitle = `Prefixo: [ ${prefix} ] | Node: ${process.version}`;
    const width = Math.max(
      42,
      Array.from(title).length,
      Array.from(subtitle).length,
    );
    const rule = "═".repeat(width + 2);
    const row = (value, color) => {
      const content = paint(color, value);
      return `${paint(ANSI.magenta, "║")} ${content}${" ".repeat(width - Array.from(value).length)} ${paint(ANSI.magenta, "║")}`;
    };

    console.log(
      `\n${paint(ANSI.magenta, `╔${rule}╗`)}\n` +
        `${row(title, `${ANSI.bold}${ANSI.cyan}`)}\n` +
        `${paint(ANSI.magenta, `╟${"─".repeat(width + 2)}╢`)}\n` +
        `${row(subtitle, ANSI.gray)}\n` +
        `${paint(ANSI.magenta, `╚${rule}╝`)}\n`,
    );

    queueWhatsApp(
      "START",
      formatWhatsAppLine("START", [title, subtitle]),
    );
  },
};

log.initWhatsApp = initWhatsAppLogger;

module.exports = log;
