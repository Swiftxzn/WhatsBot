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
 * Logger bonito com cores e símbolos
 * Uso: const log = require('./utils/logger');
 * log.info('Mensagem'), log.success('OK'), log.error('Erro'), log.warn('Aviso'), log.debug('Debug')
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

function timestamp() {
  const now = new Date();
  return `${colors.gray}[${now.toLocaleTimeString('pt-BR', { hour12: false })}]${colors.reset}`;
}

function format(label, color, symbol, ...args) {
  const prefix = `${timestamp()} ${color}${symbols[symbol]} ${colors.bright}${label}${colors.reset}`;
  return `${prefix} ${args.map(a => String(a)).join(' ')}`;
}

const log = {
  // Info geral
  info: (...args) => console.log(format('INFO', colors.cyan, 'info', ...args)),

  // Sucesso
  success: (...args) => console.log(format('OK', colors.green, 'success', ...args)),

  // Erro
  error: (...args) => console.error(format('ERRO', colors.red, 'error', ...args)),

  // Aviso
  warn: (...args) => console.log(format('AVISO', colors.yellow, 'warn', ...args)),

  // Debug
  debug: (...args) => console.log(format('DEBUG', colors.magenta, 'debug', ...args)),

  // Início do bot
  start: (...args) => console.log(format('START', colors.green, 'start', ...args)),

  // Parada
  stop: (...args) => console.log(format('STOP', colors.red, 'stop', ...args)),

  // Reinício
  restart: (...args) => console.log(format('RESTART', colors.yellow, 'restart', ...args)),

  // QR Code
  qr: (...args) => console.log(format('QR', colors.blue, 'qr', ...args)),

  // Mensagem recebida
  msg: (from, text) => console.log(
    `${timestamp()} ${colors.green}${symbols.msg}${colors.reset} ${colors.cyan}${from}${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${text.substring(0, 80)}${text.length > 80 ? '...' : ''}`
  ),

  // Comando executado
  cmd: (from, command) => console.log(
    `${timestamp()} ${colors.magenta}${symbols.cmd}${colors.reset} ${colors.cyan}${from}${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${colors.bright}/${command}${colors.reset}`
  ),

  // IA
  ai: (provider, model, text) => console.log(
    `${timestamp()} ${colors.magenta}${symbols.ai}${colors.reset} ${colors.cyan}${provider}${colors.reset}/${colors.yellow}${model}${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${text.substring(0, 60)}${text.length > 60 ? '...' : ''}`
  ),

  // Sticker
  sticker: (action) => console.log(
    `${timestamp()} ${colors.magenta}${symbols.sticker}${colors.reset} ${colors.bright}STICKER${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${action}`
  ),

  // Jogo
  game: (name) => console.log(
    `${timestamp()} ${colors.cyan}${symbols.game}${colors.reset} ${colors.bright}GAME${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${name}`
  ),

  // Config
  config: (key, value) => console.log(
    `${timestamp()} ${colors.blue}${symbols.config}${colors.reset} ${colors.bright}${key}${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${value}`
  ),

  // Lock/Limpeza
  lock: (action) => console.log(
    `${timestamp()} ${colors.yellow}${symbols.lock}${colors.reset} ${colors.bright}LOCK${colors.reset} ${colors.gray}${symbols.arrow}${colors.reset} ${action}`
  ),

  // Separador bonito
  separator: (title = '') => {
    const line = `${colors.gray}${symbols.dash.repeat(50)}${colors.reset}`;
    if (title) {
      console.log(`\n${line}\n${colors.bright}${colors.cyan}  ${title}${colors.reset}\n${line}\n`);
    } else {
      console.log(line);
    }
  },

  // Box bonito
  box: (title, lines, color = colors.cyan) => {
    const maxLen = Math.max(title.length, ...lines.map(l => l.length));
    const pad = 2;
    const width = maxLen + pad * 2;

    const top = `${color}${symbols.corner}${symbols.line.repeat(width)}${symbols.cornerEnd}${colors.reset}`;
    const bottom = `${color}${symbols.cornerBottom}${symbols.line.repeat(width)}${symbols.cornerBottomEnd}${colors.reset}`;
    const mid = `${color}${symbols.vertical}${colors.reset} ${colors.bright}${title.padEnd(maxLen)}${colors.reset} ${color}${symbols.vertical}${colors.reset}`;

    console.log(`\n${top}`);
    console.log(mid);
    console.log(`${color}${symbols.tee}${symbols.line.repeat(width)}${symbols.teeEnd}${colors.reset}`);

    lines.forEach(line => {
      console.log(`${color}${symbols.vertical}${colors.reset} ${line.padEnd(maxLen)} ${color}${symbols.vertical}${colors.reset}`);
    });

    console.log(`${bottom}\n`);
  },

  // Loading/spinner simples
  loading: (text) => {
    process.stdout.write(`${timestamp()} ${colors.yellow}${symbols.debug}${colors.reset} ${text}... `);
  },

  loadingDone: (success = true) => {
    process.stdout.write(`${success ? colors.green + symbols.success : colors.red + symbols.error}${colors.reset}\n`);
  },

  // Banner de inicialização
  banner: (name, version, prefix) => {
    const lines = [
      `${colors.bright}${colors.magenta}╔══════════════════════════════════════╗${colors.reset}`,
      `${colors.bright}${colors.magenta}║${colors.reset}  ${colors.bright}${colors.cyan}${name}${colors.reset}  ${colors.gray}v${version}${colors.reset}                    ${colors.bright}${colors.magenta}║${colors.reset}`,
      `${colors.bright}${colors.magenta}║${colors.reset}  Prefixo: ${colors.yellow}${prefix}${colors.reset}                              ${colors.bright}${colors.magenta}║${colors.reset}`,
      `${colors.bright}${colors.magenta}╚══════════════════════════════════════╝${colors.reset}`,
    ];
    console.log('\n' + lines.join('\n') + '\n');
  },
};

module.exports = log;