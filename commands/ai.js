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
 * Integração com IA (OpenAI, Anthropic, Google Gemini, Ollama)
 * Responde mensagens que não são comandos
 */

const log = require("../utils/logger");
const formatWhatsAppBox = require("../utils/whatsappBox");
const https = require("https");

let OpenAI, Anthropic, GoogleGenAI, Ollama;

try { OpenAI = require("openai"); } catch (e) {}
try { Anthropic = require("@anthropic-ai/sdk"); } catch (e) {}
try { GoogleGenAI = require("@google/generative-ai"); } catch (e) {}
try { ({ Ollama } = require("ollama")); } catch (e) {}

// Busca web simples (DuckDuckGo HTML)
async function webSearch(query) {
  return new Promise((resolve) => {
    const encoded = encodeURIComponent(query);
    const url = `https://html.duckduckgo.com/html/?q=${encoded}`;

    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        // Extrai snippets dos resultados
        const snippets = [];
        const regex = /class="result__snippet">([^<]+)</g;
        let match;
        while ((match = regex.exec(data)) !== null && snippets.length < 5) {
          snippets.push(match[1].trim());
        }
        resolve(snippets.length > 0 ? snippets.join('\n') : 'Nenhum resultado encontrado.');
      });
    }).on('error', () => resolve('Erro na busca.'));
  });
}

module.exports = (client, { prefix, config, isCommand, isOwner, reactAndReply, saveConfig }) => {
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
      log.config("IA Client", "OpenAI conectado");
    }

    // Anthropic
    if (aiConfig.provider === "anthropic" && aiConfig.apiKey && Anthropic) {
      anthropicClient = new Anthropic({ apiKey: aiConfig.apiKey });
      log.config("IA Client", "Anthropic conectado");
    }

    // Google Gemini
    if (aiConfig.provider === "gemini" && aiConfig.apiKey && GoogleGenAI) {
      const genAI = new GoogleGenAI.GoogleGenerativeAI(aiConfig.apiKey);
      geminiClient = genAI.getGenerativeModel({ model: aiConfig.model || "gemini-1.5-flash" });
      log.config("IA Client", "Google Gemini conectado");
    }

    // Ollama (local, sem API key)
    if (aiConfig.provider === "ollama" && Ollama) {
      ollamaClient = new Ollama({ host: aiConfig.ollamaHost || "http://localhost:11434" });
      log.config("IA Client", `Ollama conectado (${aiConfig.ollamaHost})`);
    }
  }

  initClients();

  // ============================================
  // FUNÇÃO PARA GERAR RESPOSTA COM IA
  // ============================================
  async function generateAIResponse(message, senderNumber = null) {
    const aiConfig = config.ai || {};
    if (!aiConfig.enabled) return null;

    // Para Ollama não precisa de API key
    if (aiConfig.provider !== "ollama" && !aiConfig.apiKey) return null;

    // Verifica se tem prompt personalizado para este número
    let systemPrompt = aiConfig.systemPrompt || "Você é um assistente útil.";
    if (senderNumber && config.customPrompts) {
      const cleanNumber = senderNumber.replace("@c.us", "").replace("@lid", "").replace(/\D/g, "");
      for (const [num, prompt] of Object.entries(config.customPrompts)) {
        const cleanConfigNum = num.replace(/\D/g, "");
        if (cleanNumber === cleanConfigNum || cleanNumber.endsWith(cleanConfigNum) || cleanConfigNum.endsWith(cleanNumber)) {
          systemPrompt = prompt;
          log.debug(`Usando prompt personalizado para ${senderNumber}`);
          break;
        }
      }
    }

    const model = aiConfig.model || getDefaultModel(aiConfig.provider);
    const maxTokens = aiConfig.maxTokens ?? 500;
    const temperature = aiConfig.temperature ?? 0.7;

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
        log.ai("OpenAI", model, "Resposta gerada.");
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
        log.ai("Anthropic", model, "Resposta gerada.");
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
        log.ai("Gemini", model, "Resposta gerada.");
        return result.response.text().trim();
      }

      // Ollama (local) - com busca web para info atual
      if (aiConfig.provider === "ollama" && ollamaClient) {
        // Injeta data atual no prompt
        const now = new Date();
        const dataAtual = now.toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        const horaAtual = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        let contextPrompt = systemPrompt + `\n\n[DATA/HORA ATUAL: ${dataAtual} às ${horaAtual}]`;

        // Detecta se precisa de info atual (datas, notícias, preços, etc)
        const needsCurrentInfo = /(hoje|agora|atual|notícias?|preço|valor|cotação|tempo|clima|resultado|jogo|eleição|2024|2025|2026|última|recente|nova|novo)/i.test(message);

        if (needsCurrentInfo) {
          log.debug("Buscando info atual na web para:", message.substring(0, 50));
          const searchResults = await webSearch(message);
          contextPrompt += `\n\n[INFORMAÇÕES ATUAIS DA WEB]\n${searchResults}\n[FIM DAS INFORMAÇÕES]`;
        }

        const response = await ollamaClient.chat({
          model: model,
          messages: [
            { role: "system", content: contextPrompt },
            { role: "user", content: message }
          ],
          options: {
            num_predict: maxTokens,
            temperature,
          },
        });
        log.ai("Ollama", model, "Resposta gerada.");
        return response.message.content.trim();
      }
    } catch (e) {
      log.error(`Erro IA (${aiConfig.provider}):`, e.message);
      return "Não foi possível processar sua mensagem agora. Tente novamente em instantes.";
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
    if (!aiConfig.enabled) {
      log.debug("IA desativada, ignorando mensagem");
      return;
    }

    // Para Ollama não precisa de API key
    if (aiConfig.provider !== "ollama" && !aiConfig.apiKey) {
      log.warn(`IA (${aiConfig.provider}) sem API key configurada`);
      return;
    }

    // Ignora mensagens do próprio bot
    if (msg.fromMe) return;

    // Ignora se for comando (opcional)
    if (aiConfig.ignoreCommands) {
      const text = (msg.body || msg.caption || "").trim();
      if (text.startsWith(prefix)) return;
    }

    // Só privados (opcional) - aceita @c.us e @lid como privados
    if (aiConfig.onlyPrivate && !msg.from.endsWith("@c.us") && !msg.from.endsWith("@lid")) {
      log.debug("Mensagem de grupo ignorada (onlyPrivate=true)");
      return;
    }

    // Não processa se for mídia sem texto
    if (!msg.body && !msg.caption) return;

    const text = (msg.body || msg.caption || "").trim();
    if (!text) return;

    // Log da mensagem recebida com número formatado
    log.msg(msg.from, text);
    log.debug(`Processando IA: provider=${aiConfig.provider}, model=${aiConfig.model}, onlyPrivate=${aiConfig.onlyPrivate}`);

    try {
      // Mostra "digitando..."
      const chat = await msg.getChat();
      await chat.sendStateTyping();

      // Passa o número do remetente para verificar prompt personalizado
      const senderNumber = msg.from;
      const response = await generateAIResponse(text, senderNumber);

      if (response) {
        await msg.reply(response);
        log.ai(aiConfig.provider, aiConfig.model, response);
      } else {
        log.warn("IA não retornou resposta");
      }

      await chat.clearState();
    } catch (e) {
      log.error("Erro handler IA:", e.message);
    }
  });

  // ============================================
  // COMANDOS DE CONFIGURAÇÃO DA IA (apenas dono)
  // ============================================

  // /ia - menu de configuração (apenas /ia sem argumentos)
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    const text = (msg.body || msg.caption || "").trim();
    if (text !== `${prefix}ia`) return;

    const aiConfig = config.ai || {};
    const status = aiConfig.enabled ? "ATIVADA" : "DESATIVADA";

    const providers = {
      openai: "OpenAI — requer chave de API",
      anthropic: "Anthropic — requer chave de API",
      gemini: "Google Gemini — requer chave de API",
      ollama: "Ollama — execução local, sem chave de API",
    };

    const currentProvider = providers[aiConfig.provider] || aiConfig.provider;
    const hasKey =
      aiConfig.provider === "ollama"
        ? "Não necessária"
        : aiConfig.apiKey
          ? "Configurada"
          : "Não configurada";

    const menu = formatWhatsAppBox("Configuração de IA", [
      { section: "Estado atual" },
      `Status: ${status}`,
      `Provedor: ${currentProvider}`,
      `Modelo: ${aiConfig.model || getDefaultModel(aiConfig.provider)}`,
      `Chave de API: ${hasKey}`,
      `Endereço do Ollama: ${aiConfig.ollamaHost || "http://localhost:11434"}`,
      { section: "Provedores" },
      "openai · Requer chave de API",
      "anthropic · Requer chave de API",
      "gemini · Google Gemini, requer chave",
      "ollama · Modelo executado localmente",
      { section: "Comandos" },
      `${prefix}ia on/off · Ativar ou desativar a IA`,
      `${prefix}ia provider <provedor> · Escolher o provedor`,
      `${prefix}ia model <modelo> · Definir o modelo`,
      `${prefix}ia key <chave> · Salvar a chave de API`,
      `${prefix}ia prompt <texto> · Definir as instruções (padrão)`,
      `${prefix}ia prompt-custom <num> <txt> · Prompt p/ número específico`,
      `${prefix}ia prompt-custom-list · Lista prompts personalizados`,
      `${prefix}ia prompt-custom-del <num> · Remove prompt personalizado`,
      `${prefix}ia temp <0-2> · Ajustar a criatividade`,
      `${prefix}ia tokens <número> · Definir o limite de tokens`,
      `${prefix}ia ignore on/off · Ignorar comandos`,
      `${prefix}ia private on/off · Responder apenas no privado`,
      `${prefix}ia ollama-host <url> · Configurar o endereço local`,
      { section: "Exemplos" },
      `${prefix}ia provider gemini`,
      `${prefix}ia model gemini-1.5-flash`,
      `${prefix}ia temp 0.7`,
      `${prefix}ia ollama-host http://localhost:11434`,
      `${prefix}ia prompt-custom 5511999999999 Seja formal, use "senhor"`,
      "Envie sua chave de API somente em uma conversa privada.",
    ]);

    return reactAndReply(msg, "🤖", menu);
  });

  // Helper para verificar subcomando exato
  const isSubCommand = (msg, subCmd) => {
    const text = (msg.body || msg.caption || "").trim();
    return text === `${prefix}ia ${subCmd}` || text.startsWith(`${prefix}ia ${subCmd} `);
  };

  // /ia on/off
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "on") && !isSubCommand(msg, "off")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "on" || args[0] === "off") {
      config.ai.enabled = args[0] === "on";
      initClients();
      saveConfig();
      log.config("IA", `${config.ai.enabled ? "Ativada" : "Desativada"}`);
      return reactAndReply(msg, config.ai.enabled ? "✅" : "⏸️", `IA ${config.ai.enabled ? "ativada" : "desativada"}.`);
    }
  });

  // /ia provider
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "provider")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "provider" && args[1]) {
      const valid = ["openai", "anthropic", "gemini", "ollama"];
      if (valid.includes(args[1].toLowerCase())) {
        config.ai.provider = args[1].toLowerCase();
        initClients();
        saveConfig();
        log.config("IA Provider", config.ai.provider);
        return reactAndReply(msg, "✅", `Provedor atualizado para *${config.ai.provider}*.`);
      }
      return reactAndReply(msg, "❌", `Provedor inválido.\n\nOpções: ${valid.join(", ")}`);
    }
  });

  // /ia model
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "model")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "model" && args[1]) {
      config.ai.model = args.slice(1).join(" ");
      saveConfig();
      log.config("IA Model", config.ai.model);
      return reactAndReply(msg, "✅", `Modelo atualizado para \`${config.ai.model}\`.`);
    }
  });

  // /ia key
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "key")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "key" && args[1]) {
      config.ai.apiKey = args.slice(1).join(" ");
      initClients();
      saveConfig();
      log.config("IA Key", "Configurada ✓");
      return reactAndReply(msg, "🔐", "Chave de API salva com sucesso. Por segurança, evite enviá-la em grupos.");
    }
  });

  // /ia ollama-host
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "ollama-host")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "ollama-host" && args[1]) {
      config.ai.ollamaHost = args[1];
      initClients();
      saveConfig();
      log.config("Ollama Host", config.ai.ollamaHost);
      return reactAndReply(msg, "✅", `Endereço do Ollama atualizado:\n\`${config.ai.ollamaHost}\``);
    }
  });

  // /ia prompt
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "prompt")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "prompt" && args[1]) {
      config.ai.systemPrompt = args.slice(1).join(" ");
      saveConfig();
      log.config("IA Prompt", "Atualizado");
      return reactAndReply(msg, "✅", "As instruções da IA foram atualizadas.");
    }
  });

  // /ia prompt-custom <número> <prompt> - Define prompt personalizado para um número
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "prompt-custom")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "prompt-custom" && args[1] && args[2]) {
      const number = args[1].replace(/\D/g, "");
      const prompt = args.slice(2).join(" ");
      if (!config.customPrompts) config.customPrompts = {};
      config.customPrompts[number] = prompt;
      saveConfig();
      log.config("Custom Prompt", `Definido para ${number}`);
      return reactAndReply(msg, "✅", `Prompt personalizado definido para *${number}*:\n\n_${prompt}_`);
    }
    return reactAndReply(msg, "ℹ", `Uso: \`${prefix}ia prompt-custom <número> <prompt>\`\n\nExemplo:\n\`${prefix}ia prompt-custom 5511999999999 Você é um atendente formal. Use "senhor".\``);
  });

  // /ia prompt-custom-list - Lista todos os prompts personalizados
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "prompt-custom-list")) return;
    const custom = config.customPrompts || {};
    if (Object.keys(custom).length === 0) {
      return reactAndReply(msg, "ℹ", "Nenhum prompt personalizado configurado.");
    }
    let list = "*PROMPTS PERSONALIZADOS:*\n\n";
    for (const [num, prompt] of Object.entries(custom)) {
      list += `📱 *${num}*\n_${prompt.substring(0, 80)}${prompt.length > 80 ? "..." : ""}_\n\n`;
    }
    return reactAndReply(msg, "📋", list);
  });

  // /ia prompt-custom-del <número> - Remove prompt personalizado
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "prompt-custom-del")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "prompt-custom-del" && args[1]) {
      const number = args[1].replace(/\D/g, "");
      if (config.customPrompts && config.customPrompts[number]) {
        delete config.customPrompts[number];
        saveConfig();
        log.config("Custom Prompt", `Removido para ${number}`);
        return reactAndReply(msg, "✅", `Prompt personalizado removido para *${number}*.`);
      }
      return reactAndReply(msg, "❌", `Nenhum prompt personalizado encontrado para *${number}*.`);
    }
    return reactAndReply(msg, "ℹ", `Uso: \`${prefix}ia prompt-custom-del <número>\``);
  });

  // /ia temp
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "temp")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "temp" && args[1]) {
      const temp = parseFloat(args[1]);
      if (temp >= 0 && temp <= 2) {
        config.ai.temperature = temp;
        saveConfig();
        log.config("IA Temp", temp);
        return reactAndReply(msg, "✅", `Temperatura atualizada para *${temp}*.`);
      }
      return reactAndReply(msg, "❌", "Informe uma temperatura entre *0* e *2*.");
    }
  });

  // /ia tokens
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "tokens")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "tokens" && args[1]) {
      const tokens = parseInt(args[1]);
      if (tokens > 0 && tokens <= 8000) {
        config.ai.maxTokens = tokens;
        saveConfig();
        log.config("IA MaxTokens", tokens);
        return reactAndReply(msg, "✅", `Limite atualizado para *${tokens} tokens*.`);
      }
      return reactAndReply(msg, "❌", "Informe um limite entre *1* e *8000 tokens*.");
    }
  });

  // /ia ignore
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "ignore")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "ignore" && args[1]) {
      config.ai.ignoreCommands = args[1] === "on";
      saveConfig();
      log.config("IA IgnoreCmds", config.ai.ignoreCommands ? "on" : "off");
      return reactAndReply(msg, config.ai.ignoreCommands ? "✅" : "⏸️", `Ignorar comandos: *${config.ai.ignoreCommands ? "ativado" : "desativado"}*.`);
    }
  });

  // /ia private
  client.on("message", async (msg) => {
    if (!isOwner(msg)) return;
    if (!isSubCommand(msg, "private")) return;
    const args = msg.body.split(" ").slice(1);
    if (args[0] === "private" && args[1]) {
      config.ai.onlyPrivate = args[1] === "on";
      saveConfig();
      log.config("IA OnlyPrivate", config.ai.onlyPrivate ? "on" : "off");
      return reactAndReply(msg, config.ai.onlyPrivate ? "🔒" : "🌐", `Respostas somente no privado: *${config.ai.onlyPrivate ? "ativado" : "desativado"}*.`);
    }
  });
};
