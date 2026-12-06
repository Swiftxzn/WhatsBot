/**
 * Comandos gerais: ping, info
 */

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand }) => {
  // /ping
  client.on("message", async (msg) => {
    if (isCommand(msg, "ping")) return reactAndReply(msg, "🏓", "pong");
  });

  // /info
  client.on("message", async (msg) => {
    if (!isCommand(msg, "info")) return;

    const info = `┏━━━━━━━━━━━━━━━━━━┓
┃  🤖 *${bot.name}*  ┃
┗━━━━━━━━━━━━━━━━━━┛

📱 *Número:* ${bot.number.replace("@c.us", "")}
👤 *Dono:* ${owner.name}
🔑 *Prefixo:* ${prefix}

┏━━━ 📋 *COMANDOS* ━━━┓
┃ ${prefix}ping      • Testa bot
┃ ${prefix}s        • Sticker (img/vid)
┃ ${prefix}saudio    • Sticker c/ áudio
┃ ${prefix}jogos     • Ver jogos
┃ ${prefix}info      • Esta msg
┗━━━━━━━━━━━━━━━━━━━┛`;

    return reactAndReply(msg, "ℹ️", info);
  });
};