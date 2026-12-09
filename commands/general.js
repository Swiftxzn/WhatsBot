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
const formatWhatsAppBox = require("../utils/whatsappBox");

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

    const menu = formatWhatsAppBox(bot.name, [
      "Assistente virtual",
      { section: "Menu principal" },
      `${prefix}ping · Verificar se o bot está ativo`,
      `${prefix}s · Criar figurinha com imagem ou vídeo`,
      `${prefix}saudio · Figurinha com áudio a partir de vídeo`,
      `${prefix}jogos · Consultar os jogos disponíveis`,
      `${prefix}info · Exibir este menu`,
      `${prefix}menu · Exibir este menu`,
      `${prefix}dono · Ver informações do proprietário`,
      `${prefix}bot · Consultar recursos e configurações`,
      { section: "Respostas automáticas" },
      "Envie uma saudação ou escreva ajuda para receber orientação.",
      { section: "Sobre" },
      "Bot de código aberto.",
      `Desenvolvido por: ${owner.name}`,
      `Contato: wa.me/${owner.number.replace("@c.us", "")}`,
    ]);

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

    const botInfo = formatWhatsAppBox(`${bot.name} · Recursos`, [
      { section: "Identificação" },
      `Número: ${bot.number.replace("@c.us", "")}`,
      `Prefixo: ${prefix}`,
      { section: "Recursos" },
      `Respostas automáticas: ${status}`,
      `Confirmação de leitura: ${viewStatus}`,
      `Resposta a ligações: ${callStatus}`,
      `Resposta a áudios: ${audioStatus}`,
      `IA conversacional: ${aiStatus}`,
      `Provedor de IA: ${aiProvider}`,
      `Modelo de IA: ${aiConfig.model || "não definido"}`,
      { section: "Comandos administrativos" },
      `${prefix}autoreply on/off · Respostas automáticas`,
      `${prefix}autoview on/off · Confirmação de leitura`,
      `${prefix}autocall on/off · Resposta a ligações`,
      `${prefix}autoaudio on/off · Resposta a áudios`,
      `${prefix}ia · Configurar a inteligência artificial`,
      `Use ${prefix}dono para ver todos os comandos.`,
    ]);

    return reactAndReply(msg, "⚙️", botInfo);
  });
};
