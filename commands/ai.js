/**
 * Integração com IA (OpenAI, Anthropic, Google Gemini, Ollama)
 * Responde mensagens que não são comandos
 */

let OpenAI, Anthropic, GoogleGenAI, Ollama;

try { OpenAI = require("openai"); } catch (e) {}
try { Anthropic = require("@anthropic-ai/sdk"); } catch (e) {}
try { GoogleGenAI = require("@google/generative-ai"); } catch (e) {}
try { Ollama = require("ollama"); } catch (e) {}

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
      // Ollama config
      ollamaHost: "http://localhost:11434",
    };
  }

  // ============================================
  // CLIENTES DE IA
  // ============================================
  let openaiClient = null;
  let anthropicClient = null;
  let geminiClient = null;
  let ollamaClient = null;

  function initClients() {
    const aiConfig = config.ai;

    // OpenAI
    if (aiConfig.provider === "openai" && aiConfig.apiKey && OpenAI) {
      openaiClient = new OpenAI({ apiKey: aiConfig.apiKey });
    }

    // Anthropic
    if (aiConfig.provider === "anthropic" && aiConfig.apiKey && Anthropic) {
      anthropicClient = new Anthropic({ apiKey: aiConfig.apiKey });
    }

    // Google Gemini
    if (aiConfig.provider === "gemini" && aiConfig.apiKey && GoogleGenAI) {
      const genAI = new GoogleGenAI.GoogleGenerativeAI(aiConfig.apiKey);
      geminiClient = genAI.getGenerativeModel({ model: aiConfig.model || "gemini-1.5-flash" });
    }

    // Ollama (local, sem API key)
    if (aiConfig.provider === "ollama" && Ollama) {
      ollamaClient = new Ollama({ host: aiConfig.ollamaHost || "http://localhost:11434" });
    }
  }

  initClients();

  // ============================================
  // FUNÇÃO PARA GERAR RESPOSTA COM IA
  // ============================================
  async function generateAIResponse(message, senderName) {
    const aiConfig = config.ai || {};
    if (!aiConfig.enabled) return null;

    // Para Ollama não precisa de API key
    if (aiConfig.provider !== "ollama" && !aiConfig.apiKey) return null;

    const systemPrompt = aiConfig.systemPrompt || "Você é um assistente útil.";
    const model = aiConfig.model || getDefaultModel(aiConfig.provider);
    const maxTokens = aiConfig.maxTokens || 500;
    const temperature = aiConfig.temperature || 0.7;

    try {
      // OpenAI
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

      // Anthropic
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

      // Google Gemini
      if (aiConfig.provider === "gemini" && geminiClient) {
        const chat = geminiClient.startChat({
          generationConfig: {
            maxOutputTokens: maxTokens,
            temperature,
          },
        });
        const result = await chat.sendMessage(`${systemPrompt}\n\nUsuário: ${message}`);
        return result.response.text().trim();
      }

      // Ollama (local)
      if (aiConfig.provider === "ollama" && ollamaClient) {
        const response = await ollamaClient.chat({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message }
          ],
          options: {
            num_predict: maxTokens,
            temperature,
          },
        });
        return response.message.content.trim();
      }
    } catch (e) {
      console.error("[AI] Erro ao gerar resposta:", e.message);
      return "❌ Erro ao processar com IA. Tente novamente.";
    }
    return null;
  }

  function getDefaultModel(provider) {
    const defaults = {
      openai: "gpt-4o-mini",
      anthropic: "claude-3-haiku",
      gemini: "gemini-1.5-flash",
      ollama: "llama3.1:8b",
    };
    return defaults[provider] || "gpt-4o-mini";
  }

  // ============================================
  // HANDLER DE MENSAGENS PARA IA
  // ============================================
  client.on("message", async (msg) => {
    const aiConfig = config.ai || {};
    if (!aiConfig.enabled) return;

    // Para Ollama não precisa de API key
    if (aiConfig.provider !== "ollama" && !aiConfig.apiKey) return;

    // Ignora mensagens do próprio bot
    if (msg.fromMe) return;

    // Ignora se for comando (opcional)
    if (aiConfig.ignoreCommands) {
      const text = (msg.body || msg.caption || "").trim();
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

    const providers = {
      openai: "🤖 OpenAI (precisa key + créditos)",
      anthropic: "🧠 Anthropic (precisa key + créditos)",
      gemini: "💎 Google Gemini (grátis: 15 req/min, 1M tokens/mês)",
      ollama: "🦙 Ollama (100% local, grátis, sem key)",
    };

    const currentProvider = providers[aiConfig.provider] || aiConfig.provider;
    const hasKey = aiConfig.provider !== "ollama" && aiConfig.apiKey ? "✅ Configurada" : (aiConfig.provider === "ollama" ? "🔓 Não precisa" : "❌ Não configurada");

    const menu = `🤖 *CONFIGURAÇÃO DE IA*

*Status:* ${status}
*Provedor:* ${currentProvider}
*Modelo:* ${aiConfig.model || getDefaultModel(aiConfig.provider)}
*API Key:* ${hasKey}
*Ollama Host:* ${aiConfig.ollamaHost || "http://localhost:11434"}

*PROVEDORES DISPONÍVEIS:*
${Object.entries(providers).map(([k, v]) => `• ${k}: ${v}`).join("\n")}

*COMANDOS:*
${prefix}ia on/off — Ativa/desativa IA
${prefix}ia provider <provedor> — openai/anthropic/gemini/ollama
${prefix}ia model <modelo> — Define modelo
${prefix}ia key <chave> — Define API Key (exceto Ollama)
${prefix}ia prompt <texto> — Muda prompt do sistema
${prefix}ia temp <0-2> — Temperatura (criatividade)
${prefix}ia tokens <num> — Max tokens da resposta
${prefix}ia ignore on/off — Ignorar comandos
${prefix}ia private on/off — Só responder em privado
${prefix}ia ollama-host <url> — Host do Ollama (padrão: http://localhost:11434)

*EXEMPLOS:*
${prefix}ia provider gemini
${prefix}ia provider ollama
${prefix}ia model gemini-1.5-flash
${prefix}ia model llama3.1:8b
${prefix}ia key SUA_KEY_AQUI
${prefix}ia prompt Você é um assistente sarcástico...
${prefix}ia temp 0.7
${prefix}ia ollama-host http://192.168.1.100:11434

*MODELOS RECOMENDADOS:*
• OpenAI: gpt-4o-mini, gpt-3.5-turbo, gpt-4o
• Anthropic: claude-3-haiku, claude-3-5-sonnet
• Gemini: gemini-1.5-flash, gemini-1.5-pro
• Ollama: llama3.1:8b, mistral:7b, gemma2:9b, phi3:mini`;

    return reactAndReply(msg, "🤖", menu);
  });

  // /ia on/off
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "on" || args[0] === "off") {
      config.ai.enabled = args[0] === "on";
      initClients();
      saveConfig();
      return reactAndReply(msg, config.ai.enabled ? "✅" : "⏸️", `IA ${config.ai.enabled ? "ativada" : "desativada"}`);
    }
  });

  // /ia provider
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "provider" && args[1]) {
      const valid = ["openai", "anthropic", "gemini", "ollama"];
      if (valid.includes(args[1].toLowerCase())) {
        config.ai.provider = args[1].toLowerCase();
        initClients();
        saveConfig();
        return reactAndReply(msg, "✅", `Provedor: ${config.ai.provider}`);
      }
      return reactAndReply(msg, "❌", `Use: ${valid.join(", ")}`);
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
      return reactAndReply(msg, "🔐", "API Key configurada!");
    }
  });

  // /ia ollama-host
  client.on("message", async (msg) => {
    if (!isCommand(msg, "ia") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "ollama-host" && args[1]) {
      config.ai.ollamaHost = args[1];
      initClients();
      saveConfig();
      return reactAndReply(msg, "✅", `Ollama Host: ${config.ai.ollamaHost}`);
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
      if (tokens > 0 && tokens <= 8000) {
        config.ai.maxTokens = tokens;
        saveConfig()
        return reactAndReply(msg, "✅", `Max tokens: ${tokens}`);
      }
      return reactAndReply(msg, "❌", "Use valor entre 1 e 8000");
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
};