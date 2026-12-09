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
 * Comandos do dono (apenas owner): /menu, /prefix, /nome, /foto, /setdono, /autoreply, /autoview, /autocall, /autoaudio, /status, /reiniciar, /limparlocks
 */

const log = require("../utils/logger");
const formatWhatsAppBox = require("../utils/whatsappBox");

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
  config,
}) => {
  // Helper para gerar menu do dono
  const ownerMenu = (p) => formatWhatsAppBox(`${bot.name} · Administração`, [
    "Central de controle do proprietário.",
    { section: "Configurações" },
    `${p}prefix <novo> · Alterar o prefixo (até 3 caracteres)`,
    `${p}nome <novo> · Alterar o nome do bot`,
    `${p}foto · Atualizar a foto do perfil`,
    `${p}setdono <número> · Alterar o número do proprietário`,
    { section: "Respostas automáticas" },
    `${p}autoreply on/off · Respostas a mensagens`,
    `${p}autoview on/off · Confirmação de leitura`,
    `${p}autocall on/off · Resposta a ligações`,
    `${p}autoaudio on/off · Resposta a áudios`,
    `${p}ia · Configurar a inteligência artificial`,
    { section: "Sistema" },
    `${p}status · Consultar o status do bot`,
    `${p}reiniciar · Reiniciar o bot`,
    `${p}limparlocks · Limpar locks do Puppeteer`,
    { section: "Status dos recursos" },
    `Respostas automáticas: ${state.autoRepliesEnabled ? "ATIVADAS" : "DESATIVADAS"}`,
    `Confirmação de leitura: ${state.autoViewEnabled ? "ATIVADA" : "DESATIVADA"}`,
    `Resposta a ligações: ${state.autoCallReplyEnabled ? "ATIVADA" : "DESATIVADA"}`,
    `Resposta a áudios: ${state.autoAudioReplyEnabled ? "ATIVADA" : "DESATIVADA"}`,
    `IA conversacional: ${config.ai?.enabled ? "ATIVADA" : "DESATIVADA"}`,
  ]);

  // /menu (apenas dono - mostra menu admin)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "menu") || !isOwner(msg)) return;
    log.cmd(msg.from, "menu (admin)");
    return reactAndReply(msg, "👑", ownerMenu(prefix));
  });

  // /dono (público - mostra info do dono + comandos admin)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "dono")) return;
    log.cmd(msg.from, "dono");
    const donoInfo = formatWhatsAppBox("Proprietário do bot", [
      `Nome: ${owner.name}`,
      `Número: ${owner.number.replace("@c.us", "")}`,
      ...(owner.lid ? [`Identificador: ${owner.lid}`] : []),
      { section: "Comandos administrativos" },
      "Disponíveis apenas para o proprietário.",
      `${prefix}prefix <novo> · Alterar o prefixo (até 3 caracteres)`,
      `${prefix}nome <novo> · Alterar o nome do bot`,
      `${prefix}foto · Atualizar a foto do perfil`,
      `${prefix}setdono <número> · Alterar o número do proprietário`,
      `${prefix}autoreply on/off · Respostas a mensagens`,
      `${prefix}autoview on/off · Confirmação de leitura`,
      `${prefix}autocall on/off · Resposta a ligações`,
      `${prefix}autoaudio on/off · Resposta a áudios`,
      `${prefix}ia · Configurar a inteligência artificial`,
      `${prefix}status · Consultar o status do bot`,
      `${prefix}reiniciar · Reiniciar o bot`,
      `${prefix}limparlocks · Limpar os locks do Puppeteer`,
      { section: "Bot" },
      `Nome: ${bot.name}`,
      `Prefixo: ${prefix}`,
    ]);

    return reactAndReply(msg, "👑", donoInfo);
  });

  // /prefix
  client.on("message", async (msg) => {
    if (!isCommand(msg, "prefix") || !isOwner(msg)) return;
    log.cmd(msg.from, "prefix");
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o novo prefixo.\n\nExemplo: *${prefix}prefix !*`);
    if (args[0].length > 3) return reactAndReply(msg, "❌", "O prefixo deve ter no máximo 3 caracteres.");
    const old = prefix;
    config.prefix = args[0];
    saveConfig();
    log.config("Prefixo", `${old} → ${args[0]}`);
    return reactAndReply(msg, "✅", `*Prefixo atualizado*\n\nAnterior: ${old}\nAtual: *${args[0]}*`);
  });

  // /nome
  client.on("message", async (msg) => {
    if (!isCommand(msg, "nome") || !isOwner(msg)) return;
    log.cmd(msg.from, "nome");
    const args = msg.body.split(" ").slice(1);
    if (!args.length) return reactAndReply(msg, "❌", `Informe o novo nome.\n\nExemplo: *${prefix}nome Meu Bot*`);
    const newName = args.join(" ");
    const old = bot.name;
    bot.name = newName;
    config.bot.name = newName;
    saveConfig();
    log.config("Nome Bot", `${old} → ${newName}`);
    return reactAndReply(msg, "✅", `*Nome atualizado*\n\nAnterior: ${old}\nAtual: *${newName}*`);
  });

  // /foto
  client.on("message", async (msg) => {
    if (!isCommand(msg, "foto") || !isOwner(msg)) return;
    log.cmd(msg.from, "foto");
    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", `Envie uma imagem ou responda a uma imagem com *${prefix}foto*.`);
    try {
      const media = await targetMsg.downloadMedia();
      await client.setProfilePicture(media);
      log.config("Foto Perfil", "Atualizada");
      return reactAndReply(msg, "✅", "A foto do perfil foi atualizada com sucesso.");
    } catch (e) {
      log.error("Erro foto:", e.message);
      return reactAndReply(msg, "❌", "Não foi possível atualizar a foto do perfil. Tente novamente.");
    }
  });

  // /setdono
  client.on("message", async (msg) => {
    if (!isCommand(msg, "setdono") || !isOwner(msg)) return;
    log.cmd(msg.from, "setdono");
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o número com código do país e DDD.\n\nExemplo: *${prefix}setdono 5511999999999*`);
    let num = args[0].replace(/\D/g, "");
    if (!num.startsWith("55")) num = "55" + num;
    num += "@c.us";
    const old = owner.number;
    owner.number = num;
    config.owner.number = num;
    saveConfig();
    log.config("Dono", "Número do proprietário atualizado.");
    return reactAndReply(msg, "✅", `*Número do proprietário atualizado*\n\nAnterior: ${old.replace("@c.us", "")}\nAtual: ${num.replace("@c.us", "")}`);
  });

  // /autoreply
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoreply") || !isOwner(msg)) return;
    log.cmd(msg.from, "autoreply");
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoreply on/off`);
    }
    state.autoRepliesEnabled = args[0].toLowerCase() === "on";
    log.config("AutoReply", state.autoRepliesEnabled ? "on" : "off");
    saveConfig();
    return reactAndReply(
      msg,
      state.autoRepliesEnabled ? "✅" : "⏹️",
      `Respostas automáticas ${state.autoRepliesEnabled ? "ativadas" : "desativadas"}.`
    );
  });

  // /autoview
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoview") || !isOwner(msg)) return;
    log.cmd(msg.from, "autoview");
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoview on/off`);
    }
    state.autoViewEnabled = args[0].toLowerCase() === "on";
    log.config("AutoView", state.autoViewEnabled ? "on" : "off");
    saveConfig();
    return reactAndReply(
      msg,
      state.autoViewEnabled ? "👁️" : "🙈",
      `Confirmação de leitura ${state.autoViewEnabled ? "ativada" : "desativada"}.`
    );
  });

  // /autocall
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autocall") || !isOwner(msg)) return;
    log.cmd(msg.from, "autocall");
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autocall on/off`);
    }
    state.autoCallReplyEnabled = args[0].toLowerCase() === "on";
    log.config("AutoCall", state.autoCallReplyEnabled ? "on" : "off");
    saveConfig();
    return reactAndReply(
      msg,
      state.autoCallReplyEnabled ? "📞" : "📵",
      `Resposta a ligações ${state.autoCallReplyEnabled ? "ativada" : "desativada"}.`
    );
  });

  // /autoaudio
  client.on("message", async (msg) => {
    if (!isCommand(msg, "autoaudio") || !isOwner(msg)) return;
    log.cmd(msg.from, "autoaudio");
    const args = msg.body.split(" ").slice(1);
    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
      return reactAndReply(msg, "❌", `Use: ${prefix}autoaudio on/off`);
    }
    state.autoAudioReplyEnabled = args[0].toLowerCase() === "on";
    log.config("AutoAudio", state.autoAudioReplyEnabled ? "on" : "off");
    saveConfig();
    return reactAndReply(
      msg,
      state.autoAudioReplyEnabled ? "🎵" : "🔇",
      `Resposta a áudios ${state.autoAudioReplyEnabled ? "ativada" : "desativada"}.`
    );
  });

  // /status
  client.on("message", async (msg) => {
    if (!isCommand(msg, "status") || !isOwner(msg)) return;
    log.cmd(msg.from, "status");
    const up = process.uptime();
    const h = Math.floor(up / 3600),
      m = Math.floor((up % 3600) / 60),
      s = Math.floor(up % 60);
    const mem = process.memoryUsage();
    const uptimeStr = `${String(h).padStart(2,"0")}h ${String(m).padStart(2,"0")}m ${String(s).padStart(2,"0")}s`;
    const memStr = `${(mem.heapUsed / 1024 / 1024).toFixed(2)} / ${(mem.heapTotal / 1024 / 1024).toFixed(2)} MB`;
    const status = formatWhatsAppBox(`${bot.name} · Status`, [
      { section: "Identificação" },
      `Prefixo: ${prefix}`,
      `Proprietário: ${owner.name}`,
      `Tempo ativo: ${uptimeStr}`,
      { section: "Sistema" },
      `Memória (heap): ${memStr}`,
      `Node.js: ${process.version}`,
      `Plataforma: ${process.platform}`,
      { section: "Recursos" },
      `Respostas automáticas: ${state.autoRepliesEnabled ? "ATIVADAS" : "DESATIVADAS"}`,
      `Confirmação de leitura: ${state.autoViewEnabled ? "ATIVADA" : "DESATIVADA"}`,
      `Resposta a ligações: ${state.autoCallReplyEnabled ? "ATIVADA" : "DESATIVADA"}`,
      `Resposta a áudios: ${state.autoAudioReplyEnabled ? "ATIVADA" : "DESATIVADA"}`,
      `IA conversacional: ${config.ai?.enabled ? "ATIVADA" : "DESATIVADA"}`,
    ]);
    return reactAndReply(msg, "📊", status);
  });

  // /reiniciar
  client.on("message", async (msg) => {
    if (!isCommand(msg, "reiniciar") || !isOwner(msg)) return;
    log.cmd(msg.from, "reiniciar");
    log.restart("Reiniciando bot solicitado pelo dono");
    await reactAndReply(msg, "🔄", "O bot está sendo reiniciado. Aguarde um instante.");
    setTimeout(() => process.exit(0), 1000);
  });

  // /limparlocks
  client.on("message", async (msg) => {
    if (!isCommand(msg, "limparlocks") || !isOwner(msg)) return;
    log.cmd(msg.from, "limparlocks");
    log.lock("Limpando locks do Puppeteer");
    cleanupLocks();
    return reactAndReply(msg, "🧹", "Os arquivos de bloqueio do Puppeteer foram removidos.");
  });
};

const config = require("../config.json");
