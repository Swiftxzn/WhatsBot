/**
 * Comandos gerais: ping, info, menu (público)
 */

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand }) => {
  // /ping
  client.on("message", async (msg) => {
    if (isCommand(msg, "ping")) return reactAndReply(msg, "🏓", "Pong! O bot está ativo e pronto para uso.");
  });

  // /info
  client.on("message", async (msg) => {
    if (!isCommand(msg, "info")) return;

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
👑 *${prefix}dono* — Info do dono + comandos de admin`;

    return reactAndReply(msg, "ℹ️", info);
  });

  // /menu (público)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "menu")) return;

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

*RESPOSTAS AUTOMÁTICAS*
Diga: oi, tchau, bom dia, obrigado, vlw, ajuda...`;

    return reactAndReply(msg, "📋", menu);
  });
};
