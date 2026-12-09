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
 * Comandos gerais: ping, info, menu, bot (público)
 */

const log = require("../utils/logger");
const formatWhatsAppMenu = require("../utils/whatsappMenu");

module.exports = (
  client,
  { prefix, bot, owner, reactAndReply, isCommand, isOwner, state, config },
) => {
  // /ping
  client.on("message", async (msg) => {
    if (isCommand(msg, "ping")) {
      log.cmd(msg.from, "ping");
      return reactAndReply(
        msg,
        "🏓",
        `*STATUS*

> Online e respondendo normalmente.`,
      );
    }
  });

  // /info e /menu exibem a mesma central pública.
  client.on("message", async (msg) => {
    const isInfo = isCommand(msg, "info");
    const isMenu = isCommand(msg, "menu");
    if (!isInfo && !isMenu) return;
    if (isMenu && isOwner(msg)) return;

    log.cmd(msg.from, isInfo ? "info" : "menu");

    const menu = formatWhatsAppMenu(
      bot.name,
      [
        {
          title: "Menu principal",
          items: [
            { command: `${prefix}ping`, description: "Verificar se o bot está ativo" },
            { command: `${prefix}s`, description: "Criar figurinha com imagem ou vídeo" },
            { command: `${prefix}saudio`, description: "Criar figurinha com áudio a partir de vídeo" },
            { command: `${prefix}jogos`, description: "Consultar os jogos disponíveis" },
            { command: `${prefix}info`, description: "Exibir este menu" },
            { command: `${prefix}menu`, description: "Exibir este menu" },
            { command: `${prefix}dono`, description: "Ver informações do proprietário" },
            { command: `${prefix}bot`, description: "Consultar recursos e configurações" },
          ],
        },
        {
          title: "Respostas automáticas",
          items: [{ note: "Envie uma saudação ou escreva ajuda para receber orientação." }],
        },
        {
          title: "Sobre",
          items: [
            { text: "Bot de código aberto." },
            { label: "Desenvolvido por", value: owner.name },
            { label: "Contato", value: `wa.me/${owner.number.replace("@c.us", "")}` },
          ],
        },
      ],
      { subtitle: "Assistente virtual" },
    );

    return reactAndReply(msg, isInfo ? "ℹ️" : "📋", menu);
  });

  // /bot - configurações e status do bot
  client.on("message", async (msg) => {
    if (!isCommand(msg, "bot")) return;

    log.cmd(msg.from, "bot");

    const aiConfig = config.ai || {};
    const status = state.autoRepliesEnabled ? "ATIVADAS" : "DESATIVADAS";
    const viewStatus = state.autoViewEnabled ? "ATIVADA" : "DESATIVADA";
    const callStatus = state.autoCallReplyEnabled
      ? "ATIVADA"
      : "DESATIVADA";
    const audioStatus = state.autoAudioReplyEnabled
      ? "ATIVADA"
      : "DESATIVADA";
    const aiStatus = aiConfig.enabled ? "ATIVADA" : "DESATIVADA";
    const aiProvider =
      aiConfig.provider === "openai"
        ? "OpenAI"
        : aiConfig.provider === "anthropic"
          ? "Anthropic"
          : aiConfig.provider === "gemini"
            ? "Gemini"
            : aiConfig.provider === "ollama"
              ? "Ollama"
              : "—";

    const botInfo = formatWhatsAppMenu(
      `${bot.name} · Recursos`,
      [
        {
          title: "Identificação",
          items: [
            { label: "Número", value: bot.number.replace("@c.us", "") },
            { label: "Prefixo", value: prefix },
          ],
        },
        {
          title: "Recursos",
          items: [
            { label: "Respostas automáticas", value: status },
            { label: "Confirmação de leitura", value: viewStatus },
            { label: "Resposta a ligações", value: callStatus },
            { label: "Resposta a áudios", value: audioStatus },
            { label: "IA conversacional", value: aiStatus },
            { label: "Provedor de IA", value: aiProvider },
            { label: "Modelo de IA", value: aiConfig.model || "não definido" },
          ],
        },
        {
          title: "Comandos administrativos",
          items: [
            { command: `${prefix}autoreply on/off`, description: "Respostas automáticas" },
            { command: `${prefix}autoview on/off`, description: "Confirmação de leitura" },
            { command: `${prefix}autocall on/off`, description: "Resposta a ligações" },
            { command: `${prefix}autoaudio on/off`, description: "Resposta a áudios" },
            { command: `${prefix}ia`, description: "Configurar a inteligência artificial" },
            { note: `Use ${prefix}dono para ver todos os comandos.` },
          ],
        },
      ],
      { subtitle: "Status e configurações" },
    );

    return reactAndReply(msg, "⚙️", botInfo);
  });
};
