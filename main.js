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

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const { bot, owner, prefix } = config;

// ============================================
// HELPERS & UTILS
// ============================================

/** Salva config no arquivo JSON */
function saveConfig() {
  fs.writeFileSync(
    path.join(__dirname, "config.json"),
    JSON.stringify({ bot, owner, prefix }, null, 2),
    "utf8"
  );
}

/** Verifica se mensagem é um comando */
const isCommand = (msg, command) =>
  msg.body === `${prefix}${command}` || msg.caption === `${prefix}${command}`;

/** Verifica se é o dono (suporta @c.us e @lid) */
const isOwner = (msg) => {
  const clean = (str) => (str || "").replace("@c.us", "").replace("@lid", "").replace(/\D/g, "");
  const from = clean(msg.from);
  const author = clean(msg.author);
  const ownerNum = clean(owner.number);
  const ownerLid = clean(owner.lid);
  return from === ownerNum || author === ownerNum || from === ownerLid || author === ownerLid;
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
      if (["lock", "SingletonLock", "SingletonCookie", "SingletonSocket"].some(
        (x) => item.startsWith(x) || item === x
      )) {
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
    execSync('taskkill /F /IM chrome.exe /IM chromium.exe 2>nul', { stdio: "ignore" });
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

// ============================================
// AUTO-REPLIES (respostas automáticas)
// ============================================

const autoReplies = {
  oi: { reaction: "👋", reply: "ooii" },
  olá: { reaction: "👋", reply: "Olá! Tudo bem?" },
  tchau: { reaction: "👋", reply: "Tchau! Até mais!" },
  obrigado: { reaction: "😊", reply: "De nada!" },
  obg: { reaction: "😊", reply: "De nada!" },
  vlw: { reaction: "👍", reply: "Valeu!" },
};

let autoRepliesEnabled = true;
let autoViewEnabled = false;

client.on("message", async (msg) => {
  // Auto-view (marcar como lido)
  if (autoViewEnabled && !msg.fromMe) {
    try {
      await msg.ack();
      const chat = await msg.getChat();
      await chat.sendSeen();
    } catch (e) {}
  }

  // Auto-replies
  if (msg.fromMe || !autoRepliesEnabled) return;

  const text = msg.body.toLowerCase().trim();

  // Match exato
  if (autoReplies[text]) {
    try {
      await msg.react(autoReplies[text].reaction);
      if (autoReplies[text].reply) await msg.reply(autoReplies[text].reply);
    } catch (e) {
      console.error("Erro auto-reply:", e);
    }
    return;
  }

  // Match parcial (palavras > 2 chars)
  for (const [keyword, data] of Object.entries(autoReplies)) {
    if (text.includes(keyword) && keyword.length > 2) {
      try {
        await msg.react(data.reaction);
        if (data.reply) await msg.reply(data.reply);
      } catch (e) {
        console.error("Erro auto-reply:", e);
      }
      break;
    }
  }
});

// ============================================
// DEBUG - Descobrir seu ID
// ============================================
client.on("message", async (msg) => {
  if (isCommand(msg, "meuoid")) {
    const info = `🔍 *DEBUG - SEU ID*

msg.from: \`${msg.from}\`
msg.author: \`${msg.author || "undefined"}\`
msg.to: \`${msg.to}\`
msg.fromMe: ${msg.fromMe}

Config owner: \`${owner.number}\`
Owner LID: \`${owner.lid || "não definido"}\`
Normalizado from: \`${(msg.from || "").replace("@c.us", "").replace("@lid", "").replace(/\D/g, "")}\`
Normalizado author: \`${(msg.author || "").replace("@c.us", "").replace("@lid", "").replace(/\D/g, "")}\`
isOwner: ${isOwner(msg)}`;
    return reactAndReply(msg, "🔍", info);
  }
});

// ============================================
// COMANDOS GERAIS
// ============================================
require("./commands/general")(client, { prefix, bot, owner, reactAndReply, isCommand });

// ============================================
// STICKERS
// ============================================
require("./commands/stickers")(client, { prefix, bot, owner, reactAndReply, isCommand, getMediaFromMsg });

// ============================================
// JOGOS
// ============================================
require("./commands/games")(client, { prefix, reactAndReply, isCommand });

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
  autoRepliesEnabled,
  autoViewEnabled,
});