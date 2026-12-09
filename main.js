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
const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const fs = require("fs");
const path = require("path");
const os = require("os");
const log = require("./utils/logger");

const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf8"),
);
const { bot, owner, prefix } = config;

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
  } catch (error) {
    log.error("Não foi possível reagir ou responder à mensagem.", error.message);
  }
}

/** Limpa locks do puppeteer (evita conflitos no hot reload) */
function cleanupLocks() {
  const sessionPaths = [
    path.join(__dirname, "session"),
    path.join(__dirname, "whatsapp-session"),
    path.join(__dirname, ".wwebjs_auth"),
  ];
  for (const sessionPath of sessionPaths) {
    if (fs.existsSync(sessionPath)) {
      fs.readdirSync(sessionPath).forEach((item) => {
        if (
          ["lock", "SingletonLock", "SingletonCookie", "SingletonSocket"].some(
            (x) => item.startsWith(x) || item === x,
          )
        ) {
          try {
            fs.unlinkSync(path.join(sessionPath, item));
            log.debug(`Lock de sessão removido: ${item}`);
          } catch (error) {
            log.debug(`Não foi possível remover o lock ${item}.`, error.message);
          }
        }
      });
    }
  }
  // Limpa locks do diretório temporário único
  try {
    const tmpSessionPath = path.join(os.tmpdir(), "whatsapp-bot-session-" + process.pid);
    if (fs.existsSync(tmpSessionPath)) {
      fs.readdirSync(tmpSessionPath).forEach((item) => {
        if (
          ["lock", "SingletonLock", "SingletonCookie", "SingletonSocket"].some(
            (x) => item.startsWith(x) || item === x,
          )
        ) {
          try {
            fs.unlinkSync(path.join(tmpSessionPath, item));
            log.debug(`Lock de sessão temp removido: ${item}`);
          } catch (error) {
            log.debug(`Não foi possível remover o lock temp ${item}.`, error.message);
          }
        }
      });
    }
  } catch (e) {
    // Ignora erros na limpeza do temp
  }
}

// ============================================
// INICIALIZAÇÃO DO CLIENT
// ============================================

cleanupLocks();

const uniqueSessionPath = path.join(os.tmpdir(), "whatsapp-bot-session-" + process.pid);

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: uniqueSessionPath }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu',
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor',
      '--ignore-certificate-errors',
      '--ignore-ssl-errors'
    ]
  },
  webVersionCache: {
    type: 'remote',
    remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
  },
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
  log.start(`${bot.name} está conectado e pronto.`);
  log.config("Prefixo", prefix);
  log.config("Provedor IA", config.ai?.provider || "desativado");
  log.config("Modelo IA", config.ai?.model || "—");

  // Envia mensagem "Bot ON" para o dono
  try {
    const state = config.state || {};
    const ai = config.ai || {};
    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    const mem = process.memoryUsage();
    const memMB = (mem.heapUsed / 1024 / 1024).toFixed(1);

    const features = [
      { name: "🤖 Inteligência Artificial", status: ai.enabled ? "✅ Ativa" : "❌ Desativada", detail: ai.enabled ? `${ai.provider} · ${ai.model}` : "—" },
      { name: "💬 Auto-Reply", status: state.autoRepliesEnabled ? "✅ Ativa" : "❌ Desativada", detail: "Respostas automáticas a mensagens" },
      { name: "👁️ Auto-View (visto)", status: state.autoViewEnabled ? "✅ Ativa" : "❌ Desativada", detail: "Marca mensagens como lidas" },
      { name: "📞 Auto-Call Reply", status: state.autoCallReplyEnabled ? "✅ Ativa" : "❌ Desativada", detail: "Resposta automática a ligações" },
      { name: "🎵 Auto-Audio Reply", status: state.autoAudioReplyEnabled ? "✅ Ativa" : "❌ Desativada", detail: "Resposta automática a áudios" },
      { name: "🔍 OSINT (Maigret)", status: true ? "✅ Disponível" : "❌ Indisponível", detail: "Busca username em 130+ sites" },
      { name: "🕵️ OSINT (Sherlock)", status: false ? "✅ Disponível" : "❌ Indisponível", detail: "Busca username alternativa" },
      { name: "📞 Phone OSINT", status: true ? "✅ Disponível" : "❌ Indisponível", detail: "Busca contas por telefone (80+ sites)" },
      { name: "📧 Email OSINT", status: true ? "✅ Disponível" : "❌ Indisponível", detail: "Busca contas por email (150+ sites)" },
    ];

    const aiInfo = ai.enabled
      ? `${ai.provider.toUpperCase()} · ${ai.model}${ai.provider === "ollama" ? ` (${ai.ollamaHost || "localhost:11434"})` : ""}`
      : "Desativada";

    const featureList = features
      .map(f => `│ ${f.status}  ${f.name}\n│    └─ ${f.detail}`)
      .join("\n");

    const startupMessage = `
╔══════════════════════════════════════════╗
║         ${bot.name} — BOT ONLINE        ║
╠══════════════════════════════════════════╣
║  🕐 Horário: ${new Date().toLocaleString("pt-BR").padEnd(30)}║
║  ⚡ Uptime: ${String(hours).padStart(2,"0")}h ${String(minutes).padStart(2,"0")}m ${String(seconds).padStart(2,"0")}s${" ".repeat(24)}║
║  💾 Memória: ${memMB} MB${" ".repeat(26)}║
║  🏷️ Prefixo: ${prefix}${" ".repeat(27)}║
║  🤖 IA: ${aiInfo.padEnd(30)}║
╠══════════════════════════════════════════╣
║  📋 RECURSOS E FUNÇÕES                    ║
╠══════════════════════════════════════════╣
${featureList}
╠══════════════════════════════════════════╣
║  💡 Use /menu para ver todos os comandos  ║
╚══════════════════════════════════════════╝
`.trim();

    await client.sendMessage(owner.number, startupMessage);
    log.success("Notificação de inicialização enviada ao proprietário.");
  } catch (error) {
    log.error("Não foi possível enviar a notificação de inicialização.", error.message);
  }
});

client.on("authenticated", () => {
  log.success("Sessão do WhatsApp autenticada.");
});

client.on("auth_failure", (message) => {
  log.error("Falha na autenticação do WhatsApp.", message);
});

client.on("disconnected", (reason) => {
  log.warn("Cliente desconectado do WhatsApp.", reason);
});

client.on("change_state", (stateName) => {
  log.debug("Estado da conexão atualizado.", stateName);
});

client.on("loading_screen", (percent, message) => {
  log.debug("Carregando sessão do WhatsApp.", `${percent}%`, message);
});

client.on("qr", (qr) => {
  log.qr("QR Code gerado. Escaneie com o WhatsApp para autenticar.");
  qrcode.generate(qr, { small: true });
});

client.on("message_create", (message) => {
  if (message.fromMe) return;
  const text = message.body || message.caption || "";
  const preview = text ? text.substring(0, 80) + (text.length > 80 ? "…" : "") : `[${message.type || (message.hasMedia ? "mídia" : "texto")}]`;
  log.msg(message.from, preview);
});

// ============================================
// AUTO-REPLIES & AUTO-VIEW (módulo separado)
// ============================================
require("./commands/autoReplies")(client, { state, prefix });

// ============================================
// DEBUG - Descobrir seu ID
// ============================================
client.on("message", async (msg) => {
  if (isCommand(msg, "meuoid")) {
    const info = `*DIAGNÓSTICO DE IDENTIFICAÇÃO*

> *DADOS DA MENSAGEM*

Origem: \`${msg.from}\`
Autor: \`${msg.author || "não informado"}\`
Destino: \`${msg.to}\`
Mensagem enviada pelo bot: ${msg.fromMe}

> *VERIFICAÇÃO DO PROPRIETÁRIO*

Número configurado: \`${owner.number}\`
Identificador alternativo: \`${owner.lid || "não definido"}\`
Permissão reconhecida: ${isOwner(msg)}`;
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
  isOwner,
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
  owner,
  reactAndReply,
  isCommand,
  isOwner,
});

log.info("Módulos e eventos registrados.");
log.start("Inicializando a conexão com o WhatsApp.");
client.initialize().catch((error) => {
  log.error("Falha ao inicializar o cliente do WhatsApp.", error);
});
