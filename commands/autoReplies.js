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
 * Auto-replies, auto-view, auto-call, auto-audio
 * Respostas automáticas para textos, ligações e áudios
 */

const log = require("../utils/logger");

module.exports = (client, { state, prefix }) => {
  // ============================================
  // CONFIGURAÇÃO DAS AUTO-RESPPOSTAS (textos)
  // ============================================
  const autoReplies = {
    oi: { reaction: "👋", reply: "Olá! Como posso ajudar?" },
    olá: { reaction: "👋", reply: "Olá! Como posso ajudar?" },
    ola: { reaction: "👋", reply: "Olá! Como posso ajudar?" },
    tchau: { reaction: "👋", reply: "Até mais. Estarei por aqui quando precisar." },
    obrigado: { reaction: "👍", reply: "Por nada! Fico à disposição." },
    obg: { reaction: "👍", reply: "Por nada! Fico à disposição." },
    vlw: { reaction: "👍", reply: "Por nada. Conte comigo." },
    flw: { reaction: "👋", reply: "Até mais. Conte comigo quando precisar." },
    "bom dia": { reaction: "☀️", reply: "Bom dia! Espero que seu dia comece muito bem." },
    "boa tarde": { reaction: "👋", reply: "Boa tarde! Como posso ajudar?" },
    "boa noite": { reaction: "👋", reply: "Boa noite. Estou à disposição." },
    "como vai": { reaction: "👍", reply: "Tudo certo por aqui. E com você?" },
    "tudo bem": { reaction: "👍", reply: "Tudo bem por aqui. Como posso ajudar?" },
    ajuda: {
      reaction: "❓",
      reply: `Para consultar os comandos disponíveis, envie *${prefix}info*.`,
    },
  };

  // Respostas para ligações
  const callReply = "Não posso atender ligações no momento. Envie uma mensagem e responderei assim que possível.";

  // Respostas para áudios
  const audioReply = "Recebi seu áudio. No momento, não consigo ouvi-lo; envie a mensagem por texto para que eu possa ajudar.";

  // ============================================
  // HANDLER DE MENSAGENS (textos, áudios, etc)
  // ============================================
  client.on("message", async (msg) => {
    // Auto-view (marcar como lido)
    if (state.autoViewEnabled && !msg.fromMe) {
      try {
        await msg.ack();
        const chat = await msg.getChat();
        await chat.sendSeen();
        log.debug("Auto-view: confirmação de leitura concluída.");
      } catch (e) {
        log.debug("Auto-view: não foi possível confirmar a leitura.", e.message);
      }
    }

    // Auto-replies para textos
    if (msg.fromMe || !state.autoRepliesEnabled) {
      // Ainda verifica áudio e call mesmo se autoReplies desligado
    } else {
      const text = (msg.body || msg.caption || "").toLowerCase().trim();

      // Helper para reagir sem quebrar
      const safeReact = async (emoji) => {
        try {
          await msg.react(emoji);
        } catch (e) {
          // Ignora erro de reação (emoji inválido, etc)
        }
      };

      // Match exato
      if (autoReplies[text]) {
        await safeReact(autoReplies[text].reaction);
        if (autoReplies[text].reply) await msg.reply(autoReplies[text].reply);
        log.debug("Auto-reply: correspondência exata encontrada; resposta enviada.");
        return;
      }

      // Match parcial (palavras > 2 chars)
      for (const [keyword, data] of Object.entries(autoReplies)) {
        if (text.includes(keyword) && keyword.length > 2) {
          await safeReact(data.reaction);
          if (data.reply) await msg.reply(data.reply);
          log.debug("Auto-reply: correspondência parcial encontrada; resposta enviada.");
          break;
        }
      }
    }

    // Auto-reply para ÁUDIO / VOICE MESSAGE
    if (state.autoAudioReplyEnabled && !msg.fromMe && (msg.type === "audio" || msg.type === "ptt")) {
      try {
        await msg.react("🎵").catch(() => {});
        await msg.reply(audioReply);
        log.ai("auto-audio", "reply", "Resposta automática enviada.");
      } catch (e) {
        log.error("Erro auto-audio:", e.message);
      }
    }
  });

  // ============================================
  // HANDLER DE LIGAÇÕES (chamadas)
  // ============================================
  client.on("call", async (call) => {
    if (!state.autoCallReplyEnabled) return;

    try {
      // Rejeita a ligação
      await call.reject();

      // Envia mensagem para quem ligou
      const chat = await call.getChat();
      await chat.sendMessage(callReply);
      log.warn("Auto-call: ligação rejeitada e mensagem de resposta enviada.");
    } catch (e) {
      log.error("Erro auto-call:", e.message);
    }
  });
};
