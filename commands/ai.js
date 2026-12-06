/**
 * Integração com IA (OpenAI / Anthropic)
 * Responde mensagens que não são comandos
 */

let OpenAI, Anthropic;

try {
  OpenAI = require("openai");
} catch (e) {}

try {
  Anthropic = require("@anthropic-ai/sdk");
} catch (e) {}

module.exports = (client, { state, prefix, config, isCommand, isOwner, reactAndReply, saveConfig }) => {
  // ============================================
  // DEFAULTS DE IA (evita undefined)
  // ============================================
  if (!config.ai) {
    config.ai = {
      enabled: false,
      provider: "openai",
      apiKey: "",
      model: "gpt-4o-mini",
      systemPrompt: "Você é um assistente virtual amigável e útil. Responda de forma natural e concisa em português. Não use formatação markdown a menos que pedido. Mantenha respostas curtas para WhatsApp.",
      maxTokens: 500,
      temperature: 0.7,
      ignoreCommands: true,
      onlyPrivate: false,
    };
  }

  // ============================================
  // CLIENTES DE IA
  // ============================================
  let openaiClient = null;
  let anthropicClient = null;

  function initClients() {
    const aiConfig = config.ai;
    if (aiConfig.provider === "openai" && aiConfig.apiKey && OpenAI) {
      openaiClient = new OpenAI({ apiKey: aiConfig.apiKey });
    }
    if (aiConfig.provider === "anthropic" && aiConfig.apiKey && Anthropic) {
      anthropicClient = new Anthropic({ apiKey: aiConfig.apiKey });
    }
  }

  initClients();

  // ============================================
  // FUNÇÃO PARA GERAR RESPOSTA COM IA
  // ============================================
  async function generateAIResponse(message, senderName) {
    const aiConfig = config.ai || {};
    if (!aiConfig.enabled || !aiConfig.apiKey) return null;

    const systemPrompt = aiConfig.systemPrompt || "Você é um assistente útil.";
    const model = aiConfig.model || "gpt-4o-mini";
    const maxTokens = aiConfig.maxTokens || 500;
    const temperature = aiConfig.temperature || 0.7;

    try {
      if (aiConfig.provider === "openai" && openaiClient) {
        const completion = await openaiClient.chat.completions.create({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message }
          ],
          max_tokens: maxTokens,
          temperature,
        });
        return completion.choices[0]?.message?.content?.trim();
      }

      if (aiConfig.provider === "anthropic" && anthropicClient) {
        const completion = await anthropicClient.messages.create({
          model,
          system: systemPrompt,
          messages: [{ role: "user", content: message }],
          max_tokens: maxTokens,
          temperature,
        });
        return completion.content[0]?.text?.trim();
      }
    } catch (e) {
      console.error("[AI] Erro ao gerar resposta:", e.message);
      return "❌ Erro ao processar com IA. Tente novamente.";
    }
    return null;
  }

  // ============================================
  // HANDLER DE MENSAGENS PARA IA
  // ============================================
  client.on("message", async (msg) => {
    const aiConfig = config.ai || {};
    if (!aiConfig.enabled || !aiConfig.apiKey) return;

    // Ignora mensagens do próprio bot
    if (msg.fromMe) return;

    // Ignora se for comando (opcional)
    if (aiConfig.ignoreCommands && isCommand(msg, "")) {
      // Verifica se é algum comando conhecido
      const text = msg.body || msg.caption || "";
      if (text.startsWith(prefix)) return;
    }

    // Só privados (opcional)
    if (aiConfig.onlyPrivate && !msg.from.endsWith("@c.us")) return;

    // Não processa se for mídia sem texto
    if (!msg.body && !msg.caption) return;

    const text = (msg.body || msg.caption || "").trim();
    if (!text) return;

    try {
      // Mostra "digitando..."
      const chat = await msg.getChat();
      await chat.sendStateTyping();

      const sender = await msg.getContact();
      const senderName = sender.pushname || sender.name || "Usuário";

      const response = await generateAIResponse(text, senderName);

      if (response) {
        await msg.reply(response);
      }

      await chat.clearState();
    } catch (e) {
      console.error("[AI] Erro no handler:", e.message);
    }
  });

  // ============================================
  // COMANDOS DE CONFIGURAÇÃO DA IA (apenas dono)
  // ============================================

  // /ia - menu de configuração
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;

    const aiConfig = config.ai || {};
    const status = aiConfig.enabled ? "✅ Ativado" : "⏸️ Desativado";
    const provider = aiConfig.provider === "openai" ? "🤖 OpenAI" : "🧠 Anthropic";
    const model = aiConfig.model || "gpt-4o-mini";
    const hasKey = aiConfig.apiKey ? "✅ Configurada" : "❌ Não configurada";

    const menu = `🤖 *CONFIGURAÇÃO DE IA*

*Status:* ${status}
*Provedor:* ${provider}
*Modelo:* ${model}
*API Key:* ${hasKey}

*COMANDOS:*
${prefix}ia on/off — Ativa/desativa IA
${prefix}ia provider openai/anthropic — Muda provedor
${prefix}ia model <modelo> — Define modelo
${prefix}ia key <chave> — Define API Key
${prefix}ia prompt <texto> — Muda prompt do sistema
${prefix}ia temp <0-2> — Temperatura (criatividade)
${prefix}ia tokens <num> — Max tokens da resposta
${prefix}ia ignore on/off — Ignorar comandos
${prefix}ia private on/off — Só responder em privado

*EXEMPLOS:*
${prefix}ia provider openai
${prefix}ia model gpt-4o-mini
${prefix}ia key sk-xxxx...
${prefix}ia prompt Você é um assistente sarcástico...
${prefix}ia temp 0.7`;

    return reactAndReply(msg, "🤖", menu);
  });

  // /ia on/off
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "on" || args[0] === "off") {
      config.ai.enabled = args[0] === "on";
      saveConfig();
      return reactAndReply(msg, config.ai.enabled ? "✅" : "⏸️", `IA ${config.ai.enabled ? "ativada" : "desativada"}`);
    }
  });

  // /ia provider
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "provider" && args[1]) {
      if (["openai", "anthropic"].includes(args[1].toLowerCase())) {
        config.ai.provider = args[1].toLowerCase();
        initClients();
        saveConfig();
        return reactAndReply(msg, "✅", `Provedor: ${config.ai.provider}`);
      }
      return reactAndReply(msg, "❌", "Use: openai ou anthropic");
    }
  });

  // /ia model
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "model" && args[1]) {
      config.ai.model = args.slice(1).join(" ");
      saveConfig();
      return reactAndReply(msg, "✅", `Modelo: ${config.ai.model}`);
    }
  });

  // /ia key
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "key" && args[1]) {
      config.ai.apiKey = args.slice(1).join(" ");
      initClients();
      saveConfig();
      return reactAndReply(msg, "🔐", "API Key configurada com sucesso!");
    }
  });

  // /ia prompt
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "prompt" && args[1]) {
      config.ai.systemPrompt = args.slice(1).join(" ");
      saveConfig();
      return reactAndReply(msg, "✅", "Prompt do sistema atualizado!");
    }
  });

  // /ia temp
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "temp" && args[1]) {
      const temp = parseFloat(args[1]);
      if (temp >= 0 && temp <= 2) {
        config.ai.temperature = temp;
        saveConfig();
        return reactAndReply(msg, "✅", `Temperatura: ${temp}`);
      }
      return reactAndReply(msg, "❌", "Use valor entre 0 e 2");
    }
  });

  // /ia tokens
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "tokens" && args[1]) {
      const tokens = parseInt(args[1]);
      if (tokens > 0 && tokens <= 4000) {
        config.ai.maxTokens = tokens;
        saveConfig();
        return reactAndReply(msg, "✅", `Max tokens: ${tokens}`);
      }
      return reactAndReply(msg, "❌", "Use valor entre 1 e 4000");
    }
  });

  // /ia ignore
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "ignore" && args[1]) {
      config.ai.ignoreCommands = args[1] === "on";
      saveConfig();
      return reactAndReply(msg, config.ai.ignoreCommands ? "✅" : "⏸️", `Ignorar comandos: ${config.ai.ignoreCommands ? "sim" : "não"}`);
    }
  });

  // /ia private
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "private" && args[1]) {
      config.ai.onlyPrivate = args[1] === "on";
      saveConfig();
      return reactAndReply(msg, config.ai.onlyPrivate ? "🔒" : "🌐", `Só privado: ${config.ai.onlyPrivate ? "sim" : "não"}`);
    }
  });

  // ============================================
  // ATUALIZA MENU /bot COM INFO DE IA
  // ============================================
  // (Isso é feito no general.js via state.ai)
};