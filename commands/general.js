/**
 * Comandos gerais: ping, info, menu, bot (público)
 */

const log = require("../utils/logger");

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, state, config }) => {
  // /ping
  client.on("message", async (msg) => {
    if (isCommand(msg, "ping")) {
      log.cmd(msg.from, "ping");
      return reactAndReply(msg, "🏓", "Pong! O bot está ativo e pronto para uso.");
    }
  });

  // /info
  client.on("message", async (msg) => {
    if (!isCommand(msg, "info")) return;

    log.cmd(msg.from, "info");

    const info = `🤖 *${bot.name}*
_Assistente virtual_

*INFORMAÇÕES*
📱 Número: ${bot.number.replace("@c.us", "")}
👤 Responsável: ${owner.name}
⌨️ Prefixo: ${prefix}

*COMANDOS DISPONÍVEIS*
🏓 *${prefix}ping* — Verificar se o bot está ativo
🎨 *${prefix}s* — Criar sticker a partir de imagem ou vídeo
🎞️ *${prefix}saudio* — Criar sticker com áudio a partir de vídeo
🎮 *${prefix}jogos* — Consultar os jogos disponíveis
ℹ️ *${prefix}info* — Exibir estas informações
📋 *${prefix}menu* — Ver este menu
👑 *${prefix}dono* — Info do dono + comandos de admin
⚙️ *${prefix}bot* — Configurações do bot`;

    return reactAndReply(msg, "ℹ️", info);
  });

  // /menu (público)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "menu")) return;

    log.cmd(msg.from, "menu");

    const menu = `🤖 *${bot.name}*
_Assistente virtual_

*COMANDOS PÚBLICOS*
🏓 *${prefix}ping* — Testar se o bot está online
🎨 *${prefix}s* — Criar sticker (img/vídeo)
🎞️ *${prefix}saudio* — Sticker com áudio (vídeo)
🎮 *${prefix}jogos* — Ver jogos disponíveis
ℹ️ *${prefix}info* — Info do bot
📋 *${prefix}menu* — Este menu
👑 *${prefix}dono* — Info do dono + comandos admin
⚙️ *${prefix}bot* — Configurações do bot

*RESPOSTAS AUTOMÁTICAS*
Diga: oi, tchau, bom dia, obrigado, vlw, ajuda...`;

    return reactAndReply(msg, "📋", menu);
  });

  // /bot - configurações e status do bot
  client.on("message", async (msg) => {
    if (!isCommand(msg, "bot")) return;

    log.cmd(msg.from, "bot");

    const aiConfig = config.ai || {};
    const status = state.autoRepliesEnabled ? "✅ Ativado" : "⏸️ Desativado";
    const viewStatus = state.autoViewEnabled ? "✅ Ativado" : "⏸️ Desativado";
    const callStatus = state.autoCallReplyEnabled ? "✅ Ativado" : "⏸️ Desativado";
    const audioStatus = state.autoAudioReplyEnabled ? "✅ Ativado" : "⏸️ Desativado";
    const aiStatus = aiConfig.enabled ? "✅ Ativado" : "⏸️ Desativado";
    const aiProvider = aiConfig.provider === "openai" ? "🤖 OpenAI" : aiConfig.provider === "anthropic" ? "🧠 Anthropic" : aiConfig.provider === "gemini" ? "💎 Gemini" : aiConfig.provider === "ollama" ? "🦙 Ollama" : "—";

    const botInfo = `⚙️ *CONFIGURAÇÕES DO BOT*

🤖 *${bot.name}*
📱 Número: ${bot.number.replace("@c.us", "")}
⌨️ Prefixo: ${prefix}

*RECURSOS AUTOMÁTICOS*
💬 Auto-Reply (textos): ${status}
👁️ Auto-View (ler msgs): ${viewStatus}
📞 Auto-Call Reply (ligações): ${callStatus}
🎵 Auto-Audio Reply (áudios): ${audioStatus}
🤖 IA Conversacional: ${aiStatus} (${aiProvider})

*COMANDOS DE CONFIGURAÇÃO (apenas dono)*
${prefix}autoreply on/off — Respostas a textos
${prefix}autoview on/off — Marcar msgs como lidas
${prefix}autocall on/off — Responder ligações
${prefix}autoaudio on/off — Responder áudios
${prefix}ia — Configurar IA completa

*Dica:* Use *${prefix}dono* para ver todos os comandos admin.`;

    return reactAndReply(msg, "⚙️", botInfo);
  });
};
