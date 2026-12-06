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
  state,
}) => {
  // Helper para gerar menu do dono
  const ownerMenu = (p) => `👑 *CENTRAL DO PROPRIETÁRIO*
_${bot.name}_

⚙️ *CONFIGURAÇÕES*
⌨️ *${p}prefix <novo>* — Alterar o prefixo (até 3 caracteres)
✏️ *${p}nome <novo>* — Alterar o nome do bot
🖼️ *${p}foto* — Atualizar a foto do perfil
👤 *${p}setdono <número>* — Alterar o número do proprietário
💬 *${p}autoreply on/off* — Respostas a textos
👁️ *${p}autoview on/off* — Confirmação de leitura
📞 *${p}autocall on/off* — Responder ligações
🎵 *${p}autoaudio on/off* — Responder áudios

🔄 *SISTEMA*
📊 *${p}status* — Consultar o status do bot
♻️ *${p}reiniciar* — Reiniciar o bot
🧹 *${p}limparlocks* — Limpar os locks do Puppeteer

*RECURSOS*
💬 Auto-Reply: ${state.autoRepliesEnabled ? "✅ Ativado" : "⏸️ Desativado"}
👁️ Auto-View: ${state.autoViewEnabled ? "✅ Ativado" : "⏸️ Desativado"}
📞 Auto-Call: ${state.autoCallReplyEnabled ? "✅ Ativado" : "⏸️ Desativado"}
🎵 Auto-Audio: ${state.autoAudioReplyEnabled ? "✅ Ativado" : "⏸️ Desativado"}`;

  // /menu (apenas dono - mostra menu admin)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "menu") || !isOwner(msg)) return;
    return reactAndReply(msg, "👑", ownerMenu(prefix));
  });

  // /dono (público - mostra info do dono + comandos admin)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "dono")) return;

    const donoInfo = `👑 *PROPRIETÁRIO DO BOT*

👤 *Nome:* ${owner.name}
📱 *Número:* ${owner.number.replace("@c.us", "")}
${owner.lid ? `🔗 *LID:* ${owner.lid}` : ""}

---

⚙️ *COMANDOS DE ADMINISTRAÇÃO*
*Apenas o dono pode usar:*

⌨️ *${prefix}prefix <novo>* — Alterar prefixo (máx 3)
✏️ *${prefix}nome <novo>* — Alterar nome do bot
🖼️ *${prefix}foto* — Mudar foto do perfil (envie img)
👤 *${prefix}setdono <num>* — Mudar número do dono
💬 *${prefix}autoreply on/off* — Respostas a textos
👁️ *${prefix}autoview on/off* — Confirmação de leitura
📞 *${prefix}autocall on/off* — Responder ligações
🎵 *${prefix}autoaudio on/off* — Responder áudios

🔄 *SISTEMA*
📊 *${prefix}status* — Status do bot (uptime, memória)
♻️ *${prefix}reiniciar* — Reinicia o bot
🧹 *${prefix}limparlocks* — Limpa locks do Puppeteer

---

*Bot:* ${bot.name} | *Prefixo:* ${prefix}`;

    return reactAndReply(msg, "👑", donoInfo);
  });

  // /prefix
  client.on("message", async (msg) => {
    if (!isCommand(msg, "prefix") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o novo prefixo.\nExemplo: ${prefix}prefix !`);
    if (args[0].length > 3) return reactAndReply(msg, "❌", "O prefixo deve ter no máximo 3 caracteres.");
    const old = prefix;
    config.prefix = args[0];
    saveConfig();
    return reactAndReply(msg, "✅", `Prefixo atualizado: *${old}* → *${args[0]}*`);
  });

  // /nome
  client.on("message", async (msg) => {
    if (!isCommand(msg, "nome") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args.length) return reactAndReply(msg, "❌", `Informe o novo nome.\nExemplo: ${prefix}nome Meu Bot`);
    const newName = args.join(" ");
    const old = bot.name;
    bot.name = newName;
    config.bot.name = newName;
    saveConfig();
    return reactAndReply(msg, "✅", `Nome atualizado: *${old}* → *${newName}*`);
  });

  // /foto
  client.on("message", async (msg) => {
    if (!isCommand(msg, "foto") || !isOwner(msg)) return;
    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", `Envie uma imagem ou responda a uma imagem com *${prefix}foto*.`);
    try {
      const media = await targetMsg.downloadMedia();
      await client.setProfilePicture(media);
      return reactAndReply(msg, "✅", "A foto do perfil foi atualizada com sucesso.");
    } catch (e) {
      console.error("Erro foto:", e);
      return reactAndReply(msg, "❌", "Não foi possível atualizar a foto do perfil. Tente novamente.");
    }
  });

  // /setdono
  client.on("message", async (msg) => {
    if (!isCommand(msg, "setdono") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o número com código do país e DDD.\nExemplo: ${prefix}setdono 5511999999999`);
    let num = args[0].replace(/\D/g, "");
    if (!num.startsWith("55")) num = "55" + num;
    num += "@c.us";
    const old = owner.number;
    owner.number = num;
    config.owner.number = num;
    saveConfig();
    return reactAndReply(msg, "✅", `Número do proprietário atualizado: ${old} → ${num}`);
  });

  // /autoreply
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoreply") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoreply on/off`);
    }
    state.autoRepliesEnabled = args[0].toLowerCase() === "on";
    return reactAndReply(
      msg,
      state.autoRepliesEnabled ? "✅" : "⏹️",
      `Auto-reply ${state.autoRepliesEnabled ? "ativado" : "desativado"}`
    );
  });

  // /autoview
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoview") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoview on/off`);
    }
    state.autoViewEnabled = args[0].toLowerCase() === "on";
    return reactAndReply(
      msg,
      state.autoViewEnabled ? "👁️" : "🙈",
      `Auto-view (marcar como lido) ${state.autoViewEnabled ? "ativado" : "desativado"}`
    );
  });

  // /autocall
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autocall") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autocall on/off`);
    }
    state.autoCallReplyEnabled = args[0].toLowerCase() === "on";
    return reactAndReply(
      msg,
      state.autoCallReplyEnabled ? "📞" : "📵",
      `Auto-Call Reply ${state.autoCallReplyEnabled ? "ativado" : "desativado"}`
    );
  });

  // /autoaudio
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoaudio") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoaudio on/off`);
    }
    state.autoAudioReplyEnabled = args[0].toLowerCase() === "on";
    return reactAndReply(
      msg,
      state.autoAudioReplyEnabled ? "🎵" : "🔇",
      `Auto-Audio Reply ${state.autoAudioReplyEnabled ? "ativado" : "desativado"}`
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
    const uptimeStr = `${String(h).padStart(2,"0")}h ${String(m).padStart(2,"0")}m ${String(s).padStart(2,"0")}s`;
    const memStr = `${(mem.heapUsed / 1024 / 1024).toFixed(2)} / ${(mem.heapTotal / 1024 / 1024).toFixed(2)} MB`;
    const status = `📊 *STATUS DO BOT*

🤖 Nome: ${bot.name}
⌨️ Prefixo: ${prefix}
👤 Proprietário: ${owner.name}
⏱️ Tempo ativo: ${uptimeStr}
💾 Memória utilizada: ${memStr}
📦 Node.js: ${process.version}
🌐 Sistema: ${process.platform}

💬 Auto-Reply: ${state.autoRepliesEnabled ? "✅ Ativado" : "⏸️ Desativado"}
👁️ Auto-View: ${state.autoViewEnabled ? "✅ Ativado" : "⏸️ Desativado"}
📞 Auto-Call: ${state.autoCallReplyEnabled ? "✅ Ativado" : "⏸️ Desativado"}
🎵 Auto-Audio: ${state.autoAudioReplyEnabled ? "✅ Ativado" : "⏸️ Desativado"}`;
    return reactAndReply(msg, "📊", status);
  });

  // /reiniciar
  client.on("message", async (msg) => {
    if (!isCommand(msg, "reiniciar") || !isOwner(msg)) return;
    await reactAndReply(msg, "🔄", "Reiniciando o bot. Aguarde um instante...");
    setTimeout(() => process.exit(0), 1000);
  });

  // /limparlocks
  client.on("message", async (msg) => {
    if (!isCommand(msg, "limparlocks") || !isOwner(msg)) return;
    cleanupLocks();
    return reactAndReply(msg, "🧹", "Locks do Puppeteer removidos com sucesso.");
  });
};

const config = require("../config.json");
