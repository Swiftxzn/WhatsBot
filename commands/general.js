/**
 * Comandos gerais: ping, info, menu, bot (público)
 */

const log = require("../utils/logger");

module.exports = (
  client,
  { prefix, bot, owner, reactAndReply, isCommand, state, config },
) => {
  // /ping
  client.on("message", async (msg) => {
    if (isCommand(msg, "ping")) {
      log.cmd(msg.from, "ping");
      return reactAndReply(
        msg,
        "🏓",
        "Pong! O bot está ativo e pronto para uso.",
      );
    }
  });

  // /info
  client.on("message", async (msg) => {
    if (!isCommand(msg, "info")) return;

    log.cmd(msg.from, "info");

    const info = `+================================+
|-----{ *${bot.name}*
|-----{ _Assistente virtual_
+================================+
|
|=====[ *MENU* ]=====
|
|-> *${prefix}ping*
|-> *${prefix}s*
|-> *${prefix}saudio*
|-> *${prefix}jogos*
|-> *${prefix}info*
|-> *${prefix}menu*
|-> *${prefix}dono*
|-> *${prefix}bot*
|
+================================+
|
|=====[ *DIREITOS AUTORAIS* ]=====
|
|-> *${bot.name}* é um bot de código aberto.
|-> Desenvolvido por: *${owner.name}*
|-> Contato: wa.me/${owner.number.replace("@c.us", "")}
|
+================================+
`;

    return reactAndReply(msg, "ℹ️", info);
  });

  // /menu (público)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "menu")) return;

    log.cmd(msg.from, "menu");

    const menu = `+================================+
|-----{ *${bot.name}*
|-----{ _Assistente virtual_
+================================+
|
|=====[ *MENU* ]=====
|
|-> *${prefix}ping*
|-> *${prefix}s*
|-> *${prefix}saudio*
|-> *${prefix}jogos*
|-> *${prefix}info*
|-> *${prefix}menu*
|-> *${prefix}dono*
|-> *${prefix}bot*
|
+================================+
|
|=====[ *DIREITOS AUTORAIS* ]=====
|
|-> *${bot.name}* é um bot de código aberto.
|-> Desenvolvido por: *${owner.name}*
|-> Contato: wa.me/${owner.number.replace("@c.us", "")}
|
+================================+`;

    return reactAndReply(msg, "📋", menu);
  });

  // /bot - configurações e status do bot
  client.on("message", async (msg) => {
    if (!isCommand(msg, "bot")) return;

    log.cmd(msg.from, "bot");

    const aiConfig = config.ai || {};
    const status = state.autoRepliesEnabled ? "✅ Ativadas" : "⏸️ Desativadas";
    const viewStatus = state.autoViewEnabled ? "✅ Ativada" : "⏸️ Desativada";
    const callStatus = state.autoCallReplyEnabled
      ? "✅ Ativada"
      : "⏸️ Desativada";
    const audioStatus = state.autoAudioReplyEnabled
      ? "✅ Ativada"
      : "⏸️ Desativada";
    const aiStatus = aiConfig.enabled ? "✅ Ativado" : "⏸️ Desativado";
    const aiProvider =
      aiConfig.provider === "openai"
        ? "🤖 OpenAI"
        : aiConfig.provider === "anthropic"
          ? "🧠 Anthropic"
          : aiConfig.provider === "gemini"
            ? "💎 Gemini"
            : aiConfig.provider === "ollama"
              ? "🦙 Ollama"
              : "—";

    const botInfo = `+================================+
|=====[ *CONFIGURAÇÕES DO BOT* ]=====
|
|-----{ *${bot.name}*
|-> Número: ${bot.number.replace("@c.us", "")}
|-> Prefixo: ${prefix}
|
|=====[ *RECURSOS AUTOMÁTICOS* ]=====
|
|-> Respostas a mensagens: ${status}
|-> Confirmação de leitura: ${viewStatus}
|-> Resposta a ligações: ${callStatus}
|-> Resposta a áudios: ${audioStatus}
|-> IA conversacional: ${aiStatus} (${aiProvider})
|
|=====[ *COMANDOS DO PROPRIETÁRIO* ]=====
|
|-> *${prefix}autoreply on/off* — Respostas automáticas
|-> *${prefix}autoview on/off* — Confirmação de leitura
|-> *${prefix}autocall on/off* — Resposta a ligações
|-> *${prefix}autoaudio on/off* — Resposta a áudios
|-> *${prefix}ia* — Configurar a inteligência artificial
|
|-> Consulte *${prefix}dono* para ver os comandos administrativos.
+================================+`;

    return reactAndReply(msg, "⚙️", botInfo);
  });
};
