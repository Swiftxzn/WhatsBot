/**
 * Comandos do dono (apenas owner): /menu, /prefix, /nome, /foto, /setdono, /autoreply, /autoview, /status, /reiniciar, /limparlocks
 */

module.exports = (client, {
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
}) => {
  // Helper para gerar menu do dono
  const ownerMenu = (p) => `┏━━━━━━━━━━━━━━━━━━━━━━━┓
┃  👑 *MENU DO DONO*       ┃
┃  ${bot.name.padEnd(20)} ┃
┗━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━━ ⚙️ *CONFIGURAÇÕES* ━━━┓
┃ ${p}prefix <novo>      • Muda prefixo (max 3)
┃ ${p}nome <novo>        • Muda nome do bot
┃ ${p}foto               • Muda foto perfil (img)
┃ ${p}setdono <num>      • Muda número do dono
┃ ${p}autoreply on/off   • Liga/desliga auto-reply
┃ ${p}autoview on/off    • Marca msgs como lidas
┗━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━━ 🔄 *SISTEMA* ━━━━━━┓
┃ ${p}status            • Status do bot
┃ ${p}reiniciar         • Reinicia o bot
┃ ${p}limparlocks       • Limpa locks puppeteer
┗━━━━━━━━━━━━━━━━━━━━━┛

📊 *Auto-Reply:* ${autoRepliesEnabled ? "✅ Ativado" : "❌ Desativado"}
👁️ *Auto-View:* ${autoViewEnabled ? "✅ Ativado" : "❌ Desativado"}`;

  // /menu
  client.on("message", async (msg) => {
    if (!isCommand(msg, "menu") || !isOwner(msg)) return;
    return reactAndReply(msg, "👑", ownerMenu(prefix));
  });

  // /prefix
  client.on("message", async (msg) => {
    if (!isCommand(msg, "prefix") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Use: ${prefix}prefix <novo>\nEx: ${prefix}prefix !`);
    if (args[0].length > 3) return reactAndReply(msg, "❌", "Prefixo máx 3 caracteres");
    const old = prefix;
    config.prefix = args[0];
    saveConfig();
    return reactAndReply(msg, "✅", `Prefixo: "${old}" → "${args[0]}"`);
  });

  // /nome
  client.on("message", async (msg) => {
    if (!isCommand(msg, "nome") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args.length) return reactAndReply(msg, "❌", `Use: ${prefix}nome <novo_nome>`);
    const newName = args.join(" ");
    const old = bot.name;
    bot.name = newName;
    config.bot.name = newName;
    saveConfig();
    return reactAndReply(msg, "✅", `Nome: "${old}" → "${newName}"`);
  });

  // /foto
  client.on("message", async (msg) => {
    if (!isCommand(msg, "foto") || !isOwner(msg)) return;
    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", `Envie/responda foto com ${prefix}foto`);
    try {
      const media = await targetMsg.downloadMedia();
      await client.setProfilePicture(media);
      return reactAndReply(msg, "✅", "Foto de perfil atualizada!");
    } catch (e) {
      console.error("Erro foto:", e);
      return reactAndReply(msg, "❌", "Erro ao atualizar foto");
    }
  });

  // /setdono
  client.on("message", async (msg) => {
    if (!isCommand(msg, "setdono") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Use: ${prefix}setdono <numero>\nEx: ${prefix}setdono 5511999999999`);
    let num = args[0].replace(/\D/g, "");
    if (!num.startsWith("55")) num = "55" + num;
    num += "@c.us";
    const old = owner.number;
    owner.number = num;
    config.owner.number = num;
    saveConfig();
    return reactAndReply(msg, "✅", `Dono: ${old} → ${num}`);
  });

  // /autoreply
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoreply") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoreply on/off`);
    }
    autoRepliesEnabled = args[0].toLowerCase() === "on";
    return reactAndReply(
      msg,
      autoRepliesEnabled ? "✅" : "⏹️",
      `Auto-reply ${autoRepliesEnabled ? "ativado" : "desativado"}`
    );
  });

  // /autoview
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoview") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoview on/off`);
    }
    autoViewEnabled = args[0].toLowerCase() === "on";
    return reactAndReply(
      msg,
      autoViewEnabled ? "👁️" : "🙈",
      `Auto-view (marcar como lido) ${autoViewEnabled ? "ativado" : "desativado"}`
    );
  });

  // /status
  client.on("message", async (msg) => {
    if (!isCommand(msg, "status") || !isOwner(msg)) return;
    const up = process.uptime();
    const h = Math.floor(up / 3600),
      m = Math.floor((up % 3600) / 60),
      s = Math.floor(up % 60);
    const mem = process.memoryUsage();
    const status = `┏━━━━━━━━━━━━━━━━━━┓
┃  📊 *STATUS*          ┃
┗━━━━━━━━━━━━━━━━━━┛

🤖 *Nome:* ${bot.name}
🔑 *Prefixo:* ${prefix}
👤 *Dono:* ${owner.name}
⏱️ *Uptime:* ${h}h ${m}m ${s}s
💾 *Memória:* ${(mem.heapUsed / 1024 / 1024).toFixed(2)} / ${(mem.heapTotal / 1024 / 1024).toFixed(2)} MB
📦 *Node:* ${process.version}
🌐 *OS:* ${process.platform}
🔄 *Auto-Reply:* ${autoRepliesEnabled ? "On" : "Off"}`;
    return reactAndReply(msg, "📊", status);
  });

  // /reiniciar
  client.on("message", async (msg) => {
    if (!isCommand(msg, "reiniciar") || !isOwner(msg)) return;
    await reactAndReply(msg, "🔄", "Reiniciando...");
    setTimeout(() => process.exit(0), 1000);
  });

  // /limparlocks
  client.on("message", async (msg) => {
    if (!isCommand(msg, "limparlocks") || !isOwner(msg)) return;
    cleanupLocks();
    return reactAndReply(msg, "🧹", "Locks limpos!");
  });
};

const config = require("../config.json");