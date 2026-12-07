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
 * Logger bonito com cores e símbolos + suporte a grupo WhatsApp "logs"
 * Uso: const log = require('./utils/logger');
 * log.info('Mensagem'), log.success('OK'), log.error('Erro'), log.warn('Aviso'), log.debug('Debug')
 *
 * Para ativar logs no WhatsApp:
 * 1. Crie um grupo chamado "logs"
 * 2. Adicione o bot no grupo
 * 3. O bot detecta automaticamente e começa a enviar logs
 */

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',

  // Cores de texto
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',

  // Background
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
  bgCyan: '\x1b[46m',
};

const symbols = {
  info: 'ℹ',
  success: '✓',
  error: '✗',
  warn: '⚠',
  debug: '›',
  start: '▶',
  stop: '■',
  restart: '⟳',
  qr: '█',
  msg: '✉',
  cmd: '⌘',
  ai: '🤖',
  sticker: '🎨',
  game: '🎮',
  config: '⚙',
  lock: '🔒',
  unlock: '🔓',
  sparkles: '✨',
  arrow: '→',
  bullet: '•',
  dash: '─',
  line: '═',
  corner: '┌',
  cornerEnd: '┐',
  cornerBottom: '└',
  cornerBottomEnd: '┘',
  vertical: '│',
  tee: '├',
  teeEnd: '┤',
};

// Emojis para WhatsApp (sem cores ANSI)
const wsSymbols = {
  info: 'ℹ️',
  success: '✅',
  error: '❌',
  warn: '⚠️',
  debug: '🔍',
  start: '🟢',
  stop: '🔴',
  restart: '🔄',
  qr: '📱',
  msg: '📨',
  cmd: '⌨️',
  ai: '🤖',
  sticker: '🎨',
  game: '🎮',
  config: '⚙️',
  lock: '🔒',
  unlock: '🔓',
  sparkles: '✨',
  arrow: '➡️',
  bullet: '•',
  dash: '─',
  line: '═',
  corner: '┌',
  cornerEnd: '┐',
  cornerBottom: '└',
  cornerBottomEnd: '┘',
  vertical: '│',
  tee: '├',
  teeEnd: '┤',
};

let whatsappClient = null;
let logsGroupId = null;
let logsQueue = [];
let isProcessingQueue = false;
const QUEUE_DELAY = 1000; // 1 seg entre mensagens (rate limit)
const MAX_QUEUE_SIZE = 50; // Limite da fila

// Função para remover cores ANSI para WhatsApp
function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '');
}

// Timestamp formatado
function timestamp() {
  const now = new Date();
  return `[${now.toLocaleTimeString('pt-BR', { hour12: false })}]`;
}

// Timestamp para WhatsApp (sem cores)
function wsTimestamp() {
  const now = new Date();
  return `[${now.toLocaleTimeString('pt-BR', { hour12: false })}]`;
}

// Formata mensagem para terminal (com cores)
function formatTerminal(label, color, symbol, ...args) {
  const prefix = `${timestamp()} ${color}${symbols[symbol]} ${colors.bright}${label}${colors.reset}`;
  return `${prefix} ${args.map(a => String(a)).join(' ')}`;
}

// Formata mensagem para WhatsApp (sem cores, com emojis)
function formatWhatsApp(label, symbol, ...args) {
  const prefix = `${wsTimestamp()} ${wsSymbols[symbol]} *${label}*`;
  return `${prefix} ${args.map(a => String(a)).join(' ')}`;
}

// Função para enviar para grupo WhatsApp
async function sendToWhatsApp(text) {
  if (!whatsappClient || !logsGroupId) return false;

  try {
    await whatsappClient.sendMessage(logsGroupId, text);
    return true;
  } catch (e) {
    // Silencioso - não quebrar o bot se falhar
    return false;
  }
}

// Processa fila de mensagens WhatsApp
async function processQueue() {
  if (isProcessingQueue || logsQueue.length === 0) return;

  isProcessingQueue = true;

  while (logsQueue.length > 0) {
    const text = logsQueue.shift();
    await sendToWhatsApp(text);
    // Delay para rate limiting
    await new Promise(r => setTimeout(r, QUEUE_DELAY));
  }

  isProcessingQueue = false;
}

// Adiciona à fila WhatsApp
function queueWhatsApp(text) {
  if (logsQueue.length >= MAX_QUEUE_SIZE) {
    logsQueue.shift(); // Remove mais antigo se cheio
  }
  logsQueue.push(text);
  if (!isProcessingQueue) {
    processQueue();
  }
}

// Inicializa cliente WhatsApp para logs
function initWhatsAppLogger(client) {
  whatsappClient = client;

  // Detecta quando bot é adicionado a grupos
  client.on('group_join', async (notification) => {
    try {
      const chat = await notification.getChat();
      if (chat.isGroup && chat.name?.toLowerCase().includes('log')) {
        logsGroupId = chat.id._serialized;
        console.log(`\n${timestamp()} ✅ Grupo de logs detectado: "${chat.name}" (${logsGroupId})`);

        // Envia mensagem de confirmação
        const msg = `📋 *Logger WhatsApp Ativado*\n\n✅ Logs do terminal serão enviados aqui\n🕐 ${new Date().toLocaleString('pt-BR')}\n🤖 Bot: ${global.botName || 'WhatsBot'}`;
        await sendToWhatsApp(msg);
      }
    } catch (e) {
      console.error('Erro ao detectar grupo logs:', e.message);
    }
  });

  // Também verifica grupos existentes na inicialização
  setTimeout(async () => {
    try {
      const chats = await client.getChats();
      for (const chat of chats) {
        if (chat.isGroup && chat.name?.toLowerCase().includes('log')) {
          logsGroupId = chat.id._serialized;
          console.log(`${timestamp()} ✅ Grupo de logs encontrado: "${chat.name}"`);
          await sendToWhatsApp(`📋 *Logger WhatsApp Reconectado*\n\n✅ Logs ativos\n🕐 ${new Date().toLocaleString('pt-BR')}`);
          break;
        }
      }
    } catch (e) {}
  }, 5000);
}

// ============================================
// FUNÇÕES DE LOG (Terminal + WhatsApp)
// ============================================

function logToBoth(terminalFn, wsLabel, wsSymbol, ...args) {
  const text = args.map(a => String(a)).join(' ');

  // Terminal (com cores)
  terminalFn(...args);

  // WhatsApp (sem cores, com emojis)
  const wsText = formatWhatsApp(wsLabel, wsSymbol, ...args);
  queueWhatsApp(wsText);
}

const log = {
  // Info geral
  info: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('INFO', '\x1b[36m', 'info', ...a)),
    'INFO', 'info', ...args
  ),

  // Sucesso
  success: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('OK', '\x1b[32m', 'success', ...a)),
    'OK', 'success', ...args
  ),

  // Erro
  error: (...args) => logToBoth(
    (...a) => console.error(formatTerminal('ERRO', '\x1b[31m', 'error', ...a)),
    'ERRO', 'error', ...args
  ),

  // Aviso
  warn: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('AVISO', '\x1b[33m', 'warn', ...a)),
    'AVISO', 'warn', ...args
  ),

  // Debug
  debug: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('DEBUG', '\x1b[35m', 'debug', ...a)),
    'DEBUG', 'debug', ...args
  ),

  // Início do bot
  start: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('START', '\x1b[32m', 'start', ...a)),
    'START', 'start', ...args
  ),

  // Parada
  stop: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('STOP', '\x1b[31m', 'stop', ...a)),
    'STOP', 'stop', ...args
  ),

  // Reinício
  restart: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('RESTART', '\x1b[33m', 'restart', ...a)),
    'RESTART', 'restart', ...args
  ),

  // QR Code
  qr: (...args) => logToBoth(
    (...a) => console.log(formatTerminal('QR', '\x1b[34m', 'qr', ...a)),
    'QR', 'qr', ...args
  ),

  // Mensagem recebida
  msg: (from, text) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[32m✉\x1b[0m \x1b[36m${from}\x1b[0m \x1b[90m→\x1b[0m ${text.substring(0, 80)}${text.length > 80 ? '...' : ''}`;
    const wsMsg = `${ws} 📨 *MSG* ${from} ➡️ ${text.substring(0, 100)}${text.length > 100 ? '...' : ''}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // Comando executado
  cmd: (from, command) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[35m⌘\x1b[0m \x1b[36m${from}\x1b[0m \x1b[90m→\x1b[0m \x1b[1m/${command}\x1b[0m`;
    const wsMsg = `${ws} ⌨️ *CMD* ${from} ➡️ /${command}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // IA
  ai: (provider, model, text) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[35m🤖\x1b[0m \x1b[36m${provider}\x1b[0m/\x1b[33m${model}\x1b[0m \x1b[90m→\x1b[0m ${text.substring(0, 60)}${text.length > 60 ? '...' : ''}`;
    const wsMsg = `${ws} 🤖 *IA* ${provider}/${model} ➡️ ${text.substring(0, 80)}${text.length > 80 ? '...' : ''}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // Sticker
  sticker: (action) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[35m🎨\x1b[0m \x1b[1mSTICKER\x1b[0m \x1b[90m→\x1b[0m ${action}`;
    const wsMsg = `${ws} 🎨 *STICKER* ➡️ ${action}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // Jogo
  game: (name) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[36m🎮\x1b[0m \x1b[1mGAME\x1b[0m \x1b[90m→\x1b[0m ${name}`;
    const wsMsg = `${ws} 🎮 *GAME* ➡️ ${name}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // Config
  config: (key, value) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[34m⚙\x1b[0m \x1b[1m${key}\x1b[0m \x1b[90m→\x1b[0m ${value}`;
    const wsMsg = `${ws} ⚙️ *CONFIG* ${key} ➡️ ${value}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // Lock/Limpeza
  lock: (action) => {
    const t = timestamp();
    const ws = wsTimestamp();
    const terminalMsg = `${t} \x1b[33m🔒\x1b[0m \x1b[1mLOCK\x1b[0m \x1b[90m→\x1b[0m ${action}`;
    const wsMsg = `${ws} 🔒 *LOCK* ➡️ ${action}`;

    console.log(terminalMsg);
    queueWhatsApp(wsMsg);
  },

  // Separador bonito
  separator: (title = '') => {
    const line = `\x1b[90m${'─'.repeat(50)}\x1b[0m`;
    if (title) {
      console.log(`\n${line}\n\x1b[1m\x1b[36m  ${title}\x1b[0m\n${line}\n`);
      queueWhatsApp(`${wsTimestamp()} 📋 *SEPARATOR* ➡️ ${title}`);
    } else {
      console.log(line);
    }
  },

  // Box bonito
  box: (title, lines, color = '\x1b[36m') => {
    const maxLen = Math.max(title.length, ...lines.map(l => l.length));
    const pad = 2;
    const width = maxLen + pad * 2;

    const top = `${color}╔${'═'.repeat(width)}╗\x1b[0m`;
    const bottom = `${color}╚${'═'.repeat(width)}╝\x1b[0m`;
    const mid = `${color}║\x1b[0m \x1b[1m${title.padEnd(maxLen)}\x1b[0m ${color}║\x1b[0m`;

    console.log(`\n${top}`);
    console.log(mid);
    console.log(`${color}╠${'═'.repeat(width)}╣\x1b[0m`);

    lines.forEach(line => {
      console.log(`${color}║\x1b[0m ${line.padEnd(maxLen)} ${color}║\x1b[0m`);
    });

    console.log(`${bottom}\n`);

    // Envia versão simplificada para WhatsApp
    const wsText = `${wsTimestamp()} 📦 *BOX* ${title}\n${lines.map(l => `• ${l}`).join('\n')}`;
    queueWhatsApp(wsText);
  },

  // Loading/spinner simples
  loading: (text) => {
    process.stdout.write(`${timestamp()} \x1b[33m›\x1b[0m ${text}... `);
  },

  loadingDone: (success = true) => {
    process.stdout.write(`${success ? '\x1b[32m✓' : '\x1b[31m✗'}\x1b[0m\n`);
  },

  // Banner de inicialização
  banner: (name, version, prefix) => {
    const lines = [
      `\x1b[1m\x1b[35m╔══════════════════════════════════════╗\x1b[0m`,
      `\x1b[1m\x1b[35m║\x1b[0m  \x1b[1m\x1b[36m${name}\x1b[0m  \x1b[90mv${version}\x1b[0m                    \x1b[1m\x1b[35m║\x1b[0m`,
      `\x1b[1m\x1b[35m║\x1b[0m  Prefixo: \x1b[33m${prefix}\x1b[0m                              \x1b[1m\x1b[35m║\x1b[0m`,
      `\x1b[1m\x1b[35m╚══════════════════════════════════════╝\x1b[0m`,
    ];
    console.log('\n' + lines.join('\n') + '\n');

    // Banner simplificado para WhatsApp
    const wsText = `🤖 *${name} v${version}*\n📱 Prefixo: ${prefix}\n🕐 ${new Date().toLocaleString('pt-BR')}`;
    queueWhatsApp(wsText);
  },
};

// Exporta função de inicialização
log.initWhatsApp = initWhatsAppLogger;

module.exports = log;