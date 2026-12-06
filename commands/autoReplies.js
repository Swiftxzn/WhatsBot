/**
 * Auto-replies e auto-reações
 * Respostas automáticas para palavras-chave
 */

module.exports = (client, { state, prefix }) => {
  // ============================================
  // CONFIGURAÇÃO DAS AUTO-RESPPOSTAS
  // ============================================
  const autoReplies = {
    oi: { reaction: "👋", reply: "Olá! Como posso ajudar?" },
    olá: { reaction: "👋", reply: "Olá! Como posso ajudar?" },
    ola: { reaction: "👋", reply: "Olá! Como posso ajudar?" },
    tchau: { reaction: "👋", reply: "Até mais! Estarei por aqui quando precisar." },
    obrigado: { reaction: "😊", reply: "Por nada! Fico à disposição." },
    obg: { reaction: "😊", reply: "Por nada! Fico à disposição." },
    vlw: { reaction: "👍", reply: "Por nada! Conte comigo." },
    flw: { reaction: "👋", reply: "Até mais! Conte comigo quando precisar." },
    "bom dia": { reaction: "🌞", reply: "Bom dia! Espero que seu dia comece muito bem." },
    "boa tarde": { reaction: "🌇", reply: "Boa tarde! Como posso ajudar?" },
    "boa noite": { reaction: "🌙", reply: "Boa noite! Estou à disposição." },
    "como vai": { reaction: "😊", reply: "Tudo certo por aqui! E com você?" },
    "tudo bem": { reaction: "😊", reply: "Tudo bem por aqui! Como posso ajudar?" },
    ajuda: {
      reaction: "❓",
      reply: `Digite *${prefix}info* para consultar os comandos disponíveis.`,
    },
  };

  // ============================================
  // HANDLER DE MENSAGENS
  // ============================================
  client.on("message", async (msg) => {
    // Auto-view (marcar como lido)
    if (state.autoViewEnabled && !msg.fromMe) {
      try {
        await msg.ack();
        const chat = await msg.getChat();
        await chat.sendSeen();
      } catch (e) {}
    }

    // Auto-replies
    if (msg.fromMe || !state.autoRepliesEnabled) return;

    const text = msg.body.toLowerCase().trim();

    // Match exato
    if (autoReplies[text]) {
      try {
        await msg.react(autoReplies[text].reaction);
        if (autoReplies[text].reply) await msg.reply(autoReplies[text].reply);
      } catch (e) {
        console.error("Erro auto-reply:", e);
      }
      return;
    }

    // Match parcial (palavras > 2 chars)
    for (const [keyword, data] of Object.entries(autoReplies)) {
      if (text.includes(keyword) && keyword.length > 2) {
        try {
          await msg.react(data.reaction);
          if (data.reply) await msg.reply(data.reply);
        } catch (e) {
          console.error("Erro auto-reply:", e);
        }
        break;
      }
    }
  });
};
