/**
 * MeuBot - WhatsApp Bot
 * Organizado em módulos para fácil manutenção
 */

// ============================================
// IMPORTS & CONFIG
// ============================================
const { Client, LocalAuth, MessageMedia } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf8"),
);
const { bot, owner, prefix } = config;

// ============================================
// HELPERS & UTILS
// ============================================

/** Salva config no arquivo JSON */
function saveConfig() {
  fs.writeFileSync(
    path.join(__dirname, "config.json"),
    JSON.stringify({ bot, owner, prefix, ai: config.ai }, null, 2),
    "utf8",
  );
}

/** Verifica se mensagem é um comando (suporta argumentos) */
const isCommand = (msg, command) => {
  const text = msg.body || msg.caption || "";
  return text === `${prefix}${command}` || text.startsWith(`${prefix}${command} `);
};

/** Verifica se é o dono (suporta @c.us e @lid) */
const isOwner = (msg) => {
  const clean = (str) =>
    (str || "").replace("@c.us", "").replace("@lid", "").replace(/\D/g, "");
  const from = clean(msg.from);
  const author = clean(msg.author);
  const ownerNum = clean(owner.number);
  const ownerLid = clean(owner.lid);
  return (
    from === ownerNum ||
    author === ownerNum ||
    from === ownerLid ||
    author === ownerLid
  );
};

/** Pega mídia da mensagem ou da respondida (quoted) */
async function getMediaFromMsg(msg) {
  if (msg.hasMedia) return msg;
  if (msg.hasQuotedMsg) {
    const quoted = await msg.getQuotedMessage();
    if (quoted?.hasMedia) return quoted;
  }
  return null;
}

/** Reage + responde (wrapper padrão) */
async function reactAndReply(msg, emoji, text) {
  try {
    await msg.react(emoji);
    if (text) await msg.reply(text);
  } catch (e) {
    console.error("Erro reactAndReply:", e);
  }
}

/** Limpa locks do puppeteer (evita conflitos no hot reload) */
function cleanupLocks() {
  const sessionPath = path.join(__dirname, "session");
  if (fs.existsSync(sessionPath)) {
    fs.readdirSync(sessionPath).forEach((item) => {
      if (
        ["lock", "SingletonLock", "SingletonCookie", "SingletonSocket"].some(
          (x) => item.startsWith(x) || item === x,
        )
      ) {
        try {
          fs.unlinkSync(path.join(sessionPath, item));
        } catch (e) {}
      }
    });
  }
}

/** Mata processos Chrome órfãos */
function killChromeProcesses() {
  try {
    execSync("taskkill /F /IM chrome.exe /IM chromium.exe 2>nul", {
      stdio: "ignore",
    });
  } catch (e) {}
}

// ============================================
// INICIALIZAÇÃO DO CLIENT
// ============================================

killChromeProcesses();
cleanupLocks();

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: "./session" }),
  puppeteer: { headless: true },
});

client.setMaxListeners(20);

// Graceful shutdown
let isShuttingDown = false;
async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log("Encerrando cliente...");
  try {
    await client.destroy();
    console.log("Cliente encerrado com sucesso");
  } catch (e) {
    console.error("Erro ao encerrar:", e);
  }
  process.exit(0);
}
["SIGINT", "SIGTERM", "SIGHUP"].forEach((sig) => process.on(sig, shutdown));

// ============================================
// EVENTOS BASE
// ============================================

client.on("ready", () => {
  console.log(`Cliente ${bot.name} está pronto!`);
  console.log(`Prefixo: ${prefix}`);
});

client.on("qr", (qr) => qrcode.generate(qr, { small: true }));

client.on("message_create", (message) => console.log(message.body));

client.initialize();

// Estado compartilhado (objeto = passagem por referência)
const state = {
  autoRepliesEnabled: true,
  autoViewEnabled: false,
  autoCallReplyEnabled: false,
  autoAudioReplyEnabled: false,
};

// ============================================
// AUTO-REPLIES & AUTO-VIEW (módulo separado)
// ============================================
require("./commands/autoReplies")(client, { state, prefix });

// ============================================
// DEBUG - Descobrir seu ID
// ============================================
client.on("message", async (msg) => {
  if (isCommand(msg, "meuoid")) {
    const info = `🔍 *DIAGNÓSTICO DE IDENTIFICAÇÃO*

Origem da mensagem: \`${msg.from}\`
Autor: \`${msg.author || "não informado"}\`
Destino: \`${msg.to}\`
Enviada pelo bot: ${msg.fromMe}

Proprietário configurado: \`${owner.number}\`
Identificador alternativo: \`${owner.lid || "não definido"}\`
Número normalizado da origem: \`${(msg.from || "").replace("@c.us", "").replace("@lid", "").replace(/\D/g, "")}\`
Número normalizado do autor: \`${(msg.author || "").replace("@c.us", "").replace("@lid", "").replace(/\D/g, "")}\`
Permissão de proprietário: ${isOwner(msg)}`;
    return reactAndReply(msg, "🔍", info);
  }
});

// ============================================
// COMANDOS GERAIS
// ============================================
require("./commands/general")(client, {
  prefix,
  bot,
  owner,
  reactAndReply,
  isCommand,
  state,
  config,
});

// ============================================
// STICKERS
// ============================================
require("./commands/stickers")(client, {
  prefix,
  bot,
  owner,
  reactAndReply,
  isCommand,
  getMediaFromMsg,
});

// ============================================
// JOGOS
// ============================================
require("./commands/games")(client, { prefix, reactAndReply, isCommand });

// ============================================
// IA (Inteligência Artificial)
// ============================================
require("./commands/ai")(client, {
  prefix,
  config,
  isCommand,
  isOwner,
  reactAndReply,
  saveConfig,
  state,
});

// ============================================
// MENU DO DONO (apenas owner)
// ============================================
require("./commands/owner")(client, {
  prefix,
  bot,
  owner,
  reactAndReply,
  isCommand,
  isOwner,
  saveConfig,
  getMediaFromMsg,
  cleanupLocks,
  state,
});
