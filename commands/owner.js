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
const formatWhatsAppMenu = require("../utils/whatsappMenu");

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
  const ownerMenu = (p) =>
    formatWhatsAppMenu(
      `${bot.name} · Administração`,
      [
        {
          title: "Configurações",
          items: [
            { command: `${p}prefix <novo>`, description: "Alterar o prefixo (até 3 caracteres)" },
            { command: `${p}nome <novo>`, description: "Alterar o nome do bot" },
            { command: `${p}foto`, description: "Atualizar a foto do perfil" },
            { command: `${p}setdono <número>`, description: "Alterar o número do proprietário" },
          ],
        },
        {
          title: "Respostas automáticas",
          items: [
            { command: `${p}autoreply on/off`, description: "Respostas a mensagens" },
            { command: `${p}autoview on/off`, description: "Confirmação de leitura" },
            { command: `${p}autocall on/off`, description: "Resposta a ligações" },
            { command: `${p}autoaudio on/off`, description: "Resposta a áudios" },
            { command: `${p}ia`, description: "Configurar a inteligência artificial" },
          ],
        },
        {
          title: "Sistema",
          items: [
            { command: `${p}status`, description: "Consultar o status do bot" },
            { command: `${p}reiniciar`, description: "Reiniciar o bot" },
            { command: `${p}limparlocks`, description: "Limpar locks do Puppeteer" },
          ],
        },
        {
          title: "Status dos recursos",
          items: [
            { label: "Respostas automáticas", value: state.autoRepliesEnabled ? "ATIVADAS" : "DESATIVADAS" },
            { label: "Confirmação de leitura", value: state.autoViewEnabled ? "ATIVADA" : "DESATIVADA" },
            { label: "Resposta a ligações", value: state.autoCallReplyEnabled ? "ATIVADA" : "DESATIVADA" },
            { label: "Resposta a áudios", value: state.autoAudioReplyEnabled ? "ATIVADA" : "DESATIVADA" },
            { label: "IA conversacional", value: config.ai?.enabled ? "ATIVADA" : "DESATIVADA" },
          ],
        },
      ],
      { subtitle: "Central de controle do proprietário" },
    );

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
    const donoInfo = formatWhatsAppMenu("Proprietário do bot", [
      {
        title: "Contato",
        items: [
          { label: "Nome", value: owner.name },
          { label: "Número", value: owner.number.replace("@c.us", "") },
          ...(owner.lid ? [{ label: "Identificador", value: owner.lid }] : []),
        ],
      },
      {
        title: "Comandos administrativos",
        items: [
          { note: "Disponíveis apenas para o proprietário." },
          { command: `${prefix}prefix <novo>`, description: "Alterar o prefixo (até 3 caracteres)" },
          { command: `${prefix}nome <novo>`, description: "Alterar o nome do bot" },
          { command: `${prefix}foto`, description: "Atualizar a foto do perfil" },
          { command: `${prefix}setdono <número>`, description: "Alterar o número do proprietário" },
          { command: `${prefix}autoreply on/off`, description: "Respostas a mensagens" },
          { command: `${prefix}autoview on/off`, description: "Confirmação de leitura" },
          { command: `${prefix}autocall on/off`, description: "Resposta a ligações" },
          { command: `${prefix}autoaudio on/off`, description: "Resposta a áudios" },
          { command: `${prefix}ia`, description: "Configurar a inteligência artificial" },
          { command: `${prefix}status`, description: "Consultar o status do bot" },
          { command: `${prefix}reiniciar`, description: "Reiniciar o bot" },
          { command: `${prefix}limparlocks`, description: "Limpar os locks do Puppeteer" },
        ],
      },
      {
        title: "Bot",
        items: [
          { label: "Nome", value: bot.name },
          { label: "Prefixo", value: prefix },
        ],
      },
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
    const status = formatWhatsAppMenu(`${bot.name} · Status`, [
      {
        title: "Identificação",
        items: [
          { label: "Prefixo", value: prefix },
          { label: "Proprietário", value: owner.name },
          { label: "Tempo ativo", value: uptimeStr },
        ],
      },
      {
        title: "Sistema",
        items: [
          { label: "Memória (heap)", value: memStr },
          { label: "Node.js", value: process.version },
          { label: "Plataforma", value: process.platform },
        ],
      },
      {
        title: "Recursos",
        items: [
          { label: "Respostas automáticas", value: state.autoRepliesEnabled ? "ATIVADAS" : "DESATIVADAS" },
          { label: "Confirmação de leitura", value: state.autoViewEnabled ? "ATIVADA" : "DESATIVADA" },
          { label: "Resposta a ligações", value: state.autoCallReplyEnabled ? "ATIVADA" : "DESATIVADA" },
          { label: "Resposta a áudios", value: state.autoAudioReplyEnabled ? "ATIVADA" : "DESATIVADAS" },
          { label: "IA conversacional", value: config.ai?.enabled ? "ATIVADA" : "DESATIVADA" },
        ],
      },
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
