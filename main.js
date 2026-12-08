/**
 * WhatsBot - WhatsApp Bot with AI
 * Copyright (C) 2024 Swiftxzn
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * WhatsBot - WhatsApp Bot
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
const log = require("./utils/logger");

const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf8"),
);
const { bot, owner, prefix, ai } = config;

// Garante que state existe no config
if (!config.state) {
  config.state = {
    autoRepliesEnabled: true,
    autoViewEnabled: false,
    autoCallReplyEnabled: false,
    autoAudioReplyEnabled: false,
  };
}
const state = config.state;

// Banner de inicialização
log.banner(bot.name, "1.0.1", prefix);

// ============================================
// HELPERS & UTILS
// ============================================

/** Salva config no arquivo JSON */
function saveConfig() {
  fs.writeFileSync(
    path.join(__dirname, "config.json"),
    JSON.stringify({ bot, owner, prefix, ai: config.ai, state: config.state }, null, 2),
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

client.setMaxListeners(50);

// Graceful shutdown
let isShuttingDown = false;
async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  log.stop("Encerrando cliente...");
  try {
    await client.destroy();
    log.success("Cliente encerrado com sucesso");
  } catch (e) {
    log.error("Erro ao encerrar:", e.message);
  }
  process.exit(0);
}
["SIGINT", "SIGTERM", "SIGHUP"].forEach((sig) => process.on(sig, shutdown));

// ============================================
// EVENTOS BASE
// ============================================

client.on("ready", async () => {
  log.start(`${bot.name} está pronto!`);
  log.config("Prefixo", prefix);
  log.config("Provedor IA", config.ai?.provider || "desativado");
  log.config("Modelo IA", config.ai?.model || "—");

  // Envia mensagem "Bot ON" para o dono
  try {
    await client.sendMessage(owner.number, `🤖 *${bot.name} ONLINE*\n\n✅ Bot iniciado com sucesso!\n🕐 ${new Date().toLocaleString("pt-BR")}\n📱 Prefixo: ${prefix}\n🤖 IA: ${config.ai?.enabled ? `${config.ai.provider} (${config.ai.model})` : "Desativada"}`);
    log.success(`Notificação "Bot ON" enviada para ${owner.number}`);
  } catch (e) {
    log.error("Erro ao enviar notificação ON:", e.message);
  }
});

client.on("qr", (qr) => {
  log.qr("QR Code gerado - escaneie com WhatsApp");
  qrcode.generate(qr, { small: true });
});

client.on("message_create", (message) => {
  if (message.fromMe) return;
  log.msg(message.from, message.body || "[mídia]");
});

client.initialize();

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
  config,
});

// ============================================
// OSINT (Maigret, Sherlock, Sites)
// ============================================
require("./commands/osint")(client, {
  prefix,
  bot,
  owner,
  reactAndReply,
  isCommand,
  isOwner,
  saveConfig,
});
