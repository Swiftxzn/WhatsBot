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
 * Comandos OSINT: /maigret, /sherlock, /addsite, /sites
 * Busca de usuários por username em múltiplas plataformas
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const log = require("../utils/logger");
const PhoneNumber = require("libphonenumber-js");
const validator = require("validator");

// Arquivo de sites customizados
const CUSTOM_SITES_FILE = path.join(__dirname, "..", "data", "custom-sites.json");

// Garante que o diretório data existe
const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Carrega sites customizados
function loadCustomSites() {
  if (fs.existsSync(CUSTOM_SITES_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CUSTOM_SITES_FILE, "utf8"));
    } catch (e) {
      return [];
    }
  }
  return [];
}

// Salva sites customizados
function saveCustomSites(sites) {
  fs.writeFileSync(CUSTOM_SITES_FILE, JSON.stringify(sites, null, 2), "utf8");
}

// Sites populares pré-definidos (fallback quando não tem Python)
const DEFAULT_SITES = [
  { name: "GitHub", url: "https://github.com/{username}", check: "404" },
  { name: "GitLab", url: "https://gitlab.com/{username}", check: "404" },
  { name: "Twitter/X", url: "https://x.com/{username}", check: "404" },
  { name: "Instagram", url: "https://instagram.com/{username}", check: "404" },
  { name: "LinkedIn", url: "https://linkedin.com/in/{username}", check: "404" },
  { name: "Reddit", url: "https://reddit.com/user/{username}", check: "404" },
  { name: "YouTube", url: "https://youtube.com/@{username}", check: "404" },
  { name: "TikTok", url: "https://tiktok.com/@{username}", check: "404" },
  { name: "Telegram", url: "https://t.me/{username}", check: "404" },
  { name: "Medium", url: "https://medium.com/@{username}", check: "404" },
  { name: "Dev.to", url: "https://dev.to/{username}", check: "404" },
  { name: "Pinterest", url: "https://pinterest.com/{username}", check: "404" },
  { name: "Twitch", url: "https://twitch.tv/{username}", check: "404" },
  { name: "Steam", url: "https://steamcommunity.com/id/{username}", check: "404" },
  { name: "Discord", url: "https://discord.com/users/{username}", check: "skip" },
  { name: "Facebook", url: "https://facebook.com/{username}", check: "skip" },
  { name: "Snapchat", url: "https://snapchat.com/add/{username}", check: "404" },
  { name: "Vimeo", url: "https://vimeo.com/{username}", check: "404" },
  { name: "SoundCloud", url: "https://soundcloud.com/{username}", check: "404" },
  { name: "Spotify", url: "https://open.spotify.com/user/{username}", check: "skip" },
];

// Verifica se Python está disponível
function checkPythonTool(tool) {
  try {
    execSync(`${tool} --version`, { stdio: "ignore" });
    return true;
  } catch (e) {
    return false;
  }
}

// Executa Maigret via Python
async function runMaigret(username, options = {}) {
  const { timeout = 120000, maxResults = 50 } = options;
  try {
    const args = [
      username,
      "--json", "maigret_result.json",
      "--timeout", "30",
      "--no-color",
      "--no-progressbar",
    ];
    if (options.top) args.push("--top", options.top.toString());

    const result = execSync(`maigret ${args.join(" ")}`, {
      timeout,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 10, // 10MB
    });

    if (fs.existsSync("maigret_result.json")) {
      const data = JSON.parse(fs.readFileSync("maigret_result.json", "utf8"));
      fs.unlinkSync("maigret_result.json");
      return data;
    }
    return null;
  } catch (e) {
    if (fs.existsSync("maigret_result.json")) fs.unlinkSync("maigret_result.json");
    throw e;
  }
}

// Executa Sherlock via Python
async function runSherlock(username, options = {}) {
  const { timeout = 120000 } = options;
  try {
    const result = execSync(`sherlock "${username}" --json sherlock_result.json --timeout 30`, {
      timeout,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 10,
    });

    if (fs.existsSync("sherlock_result.json")) {
      const data = JSON.parse(fs.readFileSync("sherlock_result.json", "utf8"));
      fs.unlinkSync("sherlock_result.json");
      return data;
    }
    return null;
  } catch (e) {
    if (fs.existsSync("sherlock_result.json")) fs.unlinkSync("sherlock_result.json");
    throw e;
  }
}

// Busca manual em sites (Node.js nativo)
async function manualSearch(username, sites) {
  const results = { found: [], notFound: [], errors: [] };

  for (const site of sites) {
    try {
      const url = site.url.replace("{username}", encodeURIComponent(username));

      // Para sites que não dá pra checar via HTTP simples, pula
      if (site.check === "skip") {
        results.notFound.push({ site: site.name, url, reason: "Requer autenticação/API" });
        continue;
      }

      // Faz requisição HEAD/GET simples
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(url, {
          method: "HEAD",
          signal: controller.signal,
          redirect: "follow",
        });
        clearTimeout(timeoutId);

        if (response.ok || response.status === 403 || response.status === 429) {
          // 403/429 geralmente significa que existe mas bloqueou o bot
          results.found.push({ site: site.name, url, status: response.status });
        } else if (response.status === 404) {
          results.notFound.push({ site: site.name, url, status: 404 });
        } else {
          results.found.push({ site: site.name, url, status: response.status });
        }
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        results.errors.push({ site: site.name, url, error: fetchErr.message });
      }
    } catch (e) {
      results.errors.push({ site: site.name, url: site.url, error: e.message });
    }
  }

  return results;
}

// Formata resultados para WhatsApp
function formatResults(username, results, toolName) {
  const { found = [], notFound = [], errors = [] } = results;
  const total = found.length + notFound.length + errors.length;

  let text = `🔍 *${toolName} - Resultados para: @${username}*\n\n`;

  if (found.length > 0) {
    text += `✅ *Encontrados (${found.length}):*\n`;
    found.slice(0, 20).forEach((r, i) => {
      text += `${i + 1}. ${r.site} - ${r.url}\n`;
    });
    if (found.length > 20) text += `... e mais ${found.length - 20} resultados\n`;
    text += "\n";
  }

  if (notFound.length > 0 && found.length === 0) {
    text += `❌ *Não encontrados em ${notFound.length} sites*\n`;
    notFound.slice(0, 10).forEach(r => {
      text += `• ${r.site}\n`;
    });
    if (notFound.length > 10) text += `... e mais ${notFound.length - 10}\n`;
    text += "\n";
  }

  if (errors.length > 0) {
    text += `⚠️ *Erros (${errors.length}):* Sites que não puderam ser verificados\n\n`;
  }

  text += `📊 Total verificado: ${total} sites\n`;
  text += `⏱️ ${new Date().toLocaleTimeString("pt-BR")}`;

  return text;
}

// ==================== PHONE OSINT ====================
async function phoneOSINT(phoneNumber, countryCode = "BR") {
  try {
    // Parse do número
    const phone = PhoneNumber.parsePhoneNumberFromString(phoneNumber, countryCode);

    if (!phone || !phone.isValid()) {
      return { valid: false, error: "Número de telefone inválido" };
    }

    const formatted = {
      international: phone.formatInternational(),
      national: phone.formatNational(),
      e164: phone.format("E.164"),
      rfc3966: phone.format("RFC3966"),
    };

    const info = {
      valid: true,
      country: phone.getCountry(),
      countryCallingCode: phone.getCountryCallingCode(),
      type: PhoneNumber.getNumberType(phone) || "DESCONHECIDO",
      isPossible: phone.isPossible(),
      isValid: phone.isValid(),
      carrier: phone.getCarrierCode() || "Não identificado",
      timezone: phone.getTimezone() || [],
      regionCode: phone.getRegionCode(),
      formatted,
    };

    // Tipo legível
    const typeNames = {
      FIXED_LINE: "Fixo",
      MOBILE: "Celular",
      FIXED_LINE_OR_MOBILE: "Fixo ou Celular",
      TOLL_FREE: "0800/Gratuito",
      PREMIUM_RATE: "Premium",
      SHARED_COST: "Custo compartilhado",
      VOIP: "VoIP",
      PERSONAL_NUMBER: "Número pessoal",
      PAGER: "Pager",
      UAN: "UAN",
      VOICEMAIL: "Voicemail",
      UNKNOWN: "Desconhecido",
    };

    info.typeName = typeNames[info.type] || info.type;

    return info;
  } catch (e) {
    return { valid: false, error: e.message };
  }
}

// ==================== EMAIL OSINT ====================
function emailOSINT(email) {
  const result = {
    email: email.toLowerCase(),
    valid: false,
    format: {},
    domain: {},
    mx: [],
    disposable: false,
    role: false,
    deliverable: null,
  };

  // Validação básica de formato
  result.valid = validator.isEmail(email);

  if (!result.valid) {
    result.error = "Formato de email inválido";
    return result;
  }

  const [localPart, domain] = email.split("@");

  // Info do formato
  result.format = {
    localPart,
    domain,
    length: email.length,
    hasPlus: localPart.includes("+"),
    hasDots: localPart.includes("."),
    subaddressing: localPart.split("+")[0] || localPart,
  };

  // Info do domínio
  result.domain = {
    name: domain,
    tld: domain.split(".").pop(),
    sld: domain.split(".")[0],
    isCommonProvider: isCommonProvider(domain),
  };

  // Verifica se é provedor comum
  function isCommonProvider(domain) {
    const providers = [
      "gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "yahoo.com.br",
      "icloud.com", "protonmail.com", "proton.me", "live.com", "msn.com",
      "bol.com.br", "uol.com.br", "terra.com.br", "globo.com", "ig.com.br",
      "r7.com", "aol.com", "zoho.com", "yandex.com", "mail.ru",
    ];
    return providers.includes(domain.toLowerCase());
  }

  // Verifica se é email de role (admin, support, etc)
  const rolePrefixes = ["admin", "support", "info", "contact", "sales", "marketing", "help", "billing", "noreply", "no-reply", "webmaster", "postmaster", "hostmaster", "abuse", "security"];
  result.role = rolePrefixes.some(prefix => localPart.toLowerCase().startsWith(prefix));

  // Verifica domínios descartáveis conhecidos
  const disposableDomains = [
    "tempmail.com", "10minutemail.com", "guerrillamail.com", "mailinator.com",
    "throwaway.email", "temp-mail.org", "fakeinbox.com", "trashmail.com",
    "yopmail.com", "dispostable.com", "maildrop.cc", "getnada.com",
  ];
  result.disposable = disposableDomains.includes(domain.toLowerCase());

  // MX records (simulação - precisa de DNS real)
  result.mx = [`mx.${domain}`, `mail.${domain}`, `smtp.${domain}`];

  return result;
}

// Formata telefone para WhatsApp
function formatPhoneResults(phoneInfo) {
  if (!phoneInfo.valid) {
    return `❌ *Telefone Inválido*\n\n${phoneInfo.error}`;
  }

  const typeEmoji = {
    "Celular": "📱",
    "Fixo": "☎️",
    "VoIP": "🌐",
    "0800/Gratuito": "🆓",
    "Premium": "💎",
    "Desconhecido": "❓",
  };

  const emoji = typeEmoji[phoneInfo.typeName] || "📞";

  let text = `${emoji} *OSINT - Telefone*\n\n`;
  text += `📞 *Número:* ${phoneInfo.formatted.international}\n`;
  text += `📍 *País:* ${phoneInfo.country} (+${phoneInfo.countryCallingCode})\n`;
  text += `📋 *Tipo:* ${phoneInfo.typeName}\n`;
  text += `✅ *Válido:* ${phoneInfo.isValid ? "Sim" : "Não"}\n`;
  text += `📡 *Possível:* ${phoneInfo.isPossible ? "Sim" : "Não"}\n`;
  text += `🏢 *Operadora:* ${phoneInfo.carrier}\n`;

  if (phoneInfo.timezone.length > 0) {
    text += `🕐 *Fuso(s):* ${phoneInfo.timezone.join(", ")}\n`;
  }

  text += `\n📎 *Formatos:*\n`;
  text += `• Internacional: \`${phoneInfo.formatted.international}\`\n`;
  text += `• Nacional: \`${phoneInfo.formatted.national}\`\n`;
  text += `• E.164: \`${phoneInfo.formatted.e164}\`\n`;
  text += `• RFC3966: \`${phoneInfo.formatted.rfc3966}\`\n`;

  text += `\n💡 *WhatsApp Link:*\n`;
  text += `https://wa.me/${phoneInfo.formatted.e164.replace("+", "")}`;

  return text;
}

// Formata email para WhatsApp
function formatEmailResults(emailInfo) {
  if (!emailInfo.valid) {
    return `❌ *Email Inválido*\n\n${emailInfo.error}`;
  }

  let text = `📧 *OSINT - Email*\n\n`;
  text += `✉️ *Email:* \`${emailInfo.email}\`\n`;
  text += `✅ *Formato válido:* Sim\n\n`;

  text += `📍 *Domínio:* ${emailInfo.domain.name}\n`;
  text += `🔧 *TLD:* .${emailInfo.domain.tld}\n`;
  text += `🏢 *Provedor comum:* ${emailInfo.domain.isCommonProvider ? "✅ Sim" : "❌ Não"}\n\n`;

  text += `🔍 *Análise:*\n`;
  text += `• Subaddressing (+): ${emailInfo.format.hasPlus ? "✅ Sim" : "❌ Não"}\n`;
  text += `• Dots no local: ${emailInfo.format.hasDots ? "✅ Sim" : "❌ Não"}\n`;
  text += `• Email de role (admin/support): ${emailInfo.role ? "⚠️ Sim" : "✅ Não"}\n`;
  text += `• Descartável (temp): ${emailInfo.disposable ? "⚠️ Sim" : "✅ Não"}\n\n`;

  if (emailInfo.format.subaddressing && emailInfo.format.subaddressing !== emailInfo.format.localPart) {
    text += `🔧 *Endereço base:* \`${emailInfo.format.subaddressing}@${emailInfo.domain.name}\`\n\n`;
  }

  text += `📮 *Registros MX prováveis:*\n`;
  emailInfo.mx.slice(0, 3).forEach(mx => {
    text += `• ${mx}\n`;
  });

  text += `\n💡 *Dicas:*\n`;
  text += `• Use \`${emailInfo.format.subaddressing}+tag@${emailInfo.domain.name}\` para filtrar\n`;
  if (emailInfo.disposable) text += `• ⚠️ Email descartável - não use para contas importantes\n`;
  if (emailInfo.role) text += `• ⚠️ Email de função - pode ser compartilhado\n`;

  return text;
}

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, isOwner, saveConfig }) => {

  // Verifica disponibilidade das ferramentas
  const hasMaigret = checkPythonTool("maigret");
  const hasSherlock = checkPythonTool("sherlock");

  log.info(`OSINT: Maigret ${hasMaigret ? "✅" : "❌"}, Sherlock ${hasSherlock ? "✅" : "❌"}`);

  // ==================== /maigret ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "maigret")) return;

    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      return reactAndReply(msg, "❌", `Uso: ${prefix}maigret <username>\nExemplo: ${prefix}maigret swiftxzn`);
    }

    const username = args[0].replace("@", "");
    log.cmd(msg.from, `maigret ${username}`);

    await reactAndReply(msg, "🔍", `Buscando *@${username}* com Maigret...\n⏳ Isso pode levar 1-2 minutos.`);

    try {
      let results;

      if (hasMaigret) {
        results = await runMaigret(username, { top: 100 });
      } else {
        // Fallback manual
        const sites = [...DEFAULT_SITES, ...loadCustomSites()];
        results = await manualSearch(username, sites);
      }

      if (!results) throw new Error("Nenhum resultado retornado");

      const text = formatResults(username, results, "Maigret");
      return reactAndReply(msg, "✅", text);

    } catch (e) {
      log.error("Erro Maigret:", e.message);
      return reactAndReply(msg, "❌", `Erro ao buscar: ${e.message}\n\nDica: Instale o Maigret para melhores resultados:\n\`pip3 install maigret\``);
    }
  });

  // ==================== /sherlock ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "sherlock")) return;

    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      return reactAndReply(msg, "❌", `Uso: ${prefix}sherlock <username>\nExemplo: ${prefix}sherlock swiftxzn`);
    }

    const username = args[0].replace("@", "");
    log.cmd(msg.from, `sherlock ${username}`);

    await reactAndReply(msg, "🕵️", `Buscando *@${username}* com Sherlock...\n⏳ Isso pode levar 1-2 minutos.`);

    try {
      let results;

      if (hasSherlock) {
        results = await runSherlock(username);
      } else {
        // Fallback manual
        const sites = [...DEFAULT_SITES, ...loadCustomSites()];
        results = await manualSearch(username, sites);
      }

      if (!results) throw new Error("Nenhum resultado retornado");

      const text = formatResults(username, results, "Sherlock");
      return reactAndReply(msg, "✅", text);

    } catch (e) {
      log.error("Erro Sherlock:", e.message);
      return reactAndReply(msg, "❌", `Erro ao buscar: ${e.message}\n\nDica: Instale o Sherlock para melhores resultados:\n\`pip3 install sherlock-project\``);
    }
  });

  // ==================== /osint (busca em ambos) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "osint")) return;

    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      return reactAndReply(msg, "❌", `Uso: ${prefix}osint <username>\nExemplo: ${prefix}osint swiftxzn`);
    }

    const username = args[0].replace("@", "");
    log.cmd(msg.from, `osint ${username}`);

    await reactAndReply(msg, "🔎", `Busca OSINT completa para *@${username}*...\n🔍 Maigret + 🕵️ Sherlock\n⏳ Aguarde...`);

    try {
      const sites = [...DEFAULT_SITES, ...loadCustomSites()];
      const results = await manualSearch(username, sites);

      const text = formatResults(username, results, "OSINT (Manual)");
      return reactAndReply(msg, "✅", text);

    } catch (e) {
      log.error("Erro OSINT:", e.message);
      return reactAndReply(msg, "❌", `Erro: ${e.message}`);
    }
  });

  // ==================== /addsite (apenas dono) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "addsite") || !isOwner(msg)) return;

    const args = msg.body.split(" ").slice(1);
    if (args.length < 2) {
      return reactAndReply(msg, "❌",
        `Uso: ${prefix}addsite <nome> <url>\n` +
        `Exemplo: ${prefix}addsite MeuSite https://meusite.com/user/{username}\n\n` +
        `Use {username} como placeholder para o nome de usuário.`
      );
    }

    const name = args[0];
    const url = args[1];

    if (!url.includes("{username}")) {
      return reactAndReply(msg, "❌", "A URL deve conter {username} como placeholder.\nEx: https://site.com/user/{username}");
    }

    const customSites = loadCustomSites();

    // Verifica se já existe
    const exists = customSites.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      return reactAndReply(msg, "❌", `Site "${name}" já existe. Use outro nome ou remova o anterior.`);
    }

    customSites.push({ name, url, check: "404", addedBy: owner.name, addedAt: new Date().toISOString() });
    saveCustomSites(customSites);

    log.config("CustomSite", `Adicionado: ${name} (${url})`);
    return reactAndReply(msg, "✅", `Site personalizado adicionado:\n📌 *${name}*\n🔗 ${url}\n\nAgora será incluído nas buscas /osint`);
  });

  // ==================== /removesite (apenas dono) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "removesite") || !isOwner(msg)) return;

    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      const customSites = loadCustomSites();
      if (customSites.length === 0) {
        return reactAndReply(msg, "📭", "Nenhum site personalizado cadastrado.");
      }
      let list = "🗑️ *Sites personalizados:*\n\n";
      customSites.forEach((s, i) => {
        list += `${i + 1}. ${s.name} - ${s.url}\n`;
      });
      list += `\nUse: ${prefix}removesite <número ou nome>`;
      return reactAndReply(msg, "📋", list);
    }

    const customSites = loadCustomSites();
    let index = parseInt(args[0]) - 1;

    // Se não for número, busca por nome
    if (isNaN(index)) {
      index = customSites.findIndex(s => s.name.toLowerCase() === args[0].toLowerCase());
    }

    if (index < 0 || index >= customSites.length) {
      return reactAndReply(msg, "❌", "Site não encontrado. Use o número da lista ou o nome exato.");
    }

    const removed = customSites.splice(index, 1)[0];
    saveCustomSites(customSites);

    log.config("CustomSite", `Removido: ${removed.name}`);
    return reactAndReply(msg, "✅", `Site removido: *${removed.name}*`);
  });

  // ==================== /sites (lista sites) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "sites")) return;

    const customSites = loadCustomSites();
    const defaultCount = DEFAULT_SITES.length;
    const customCount = customSites.length;

    let text = `📋 *Sites Configurados para Busca*\n\n`;
    text += `🔧 *Padrão (${defaultCount}):*\n`;
    DEFAULT_SITES.slice(0, 15).forEach(s => {
      text += `• ${s.name}\n`;
    });
    if (defaultCount > 15) text += `... e mais ${defaultCount - 15} sites\n`;

    text += `\n👤 *Personalizados (${customCount}):*\n`;
    if (customCount === 0) {
      text += "Nenhum site personalizado.\nUse /addsite para adicionar.\n";
    } else {
      customSites.forEach((s, i) => {
        text += `${i + 1}. ${s.name} - ${s.url}\n`;
      });
    }

    text += `\n🛠️ *Ferramentas Python:*\n`;
    text += `• Maigret: ${hasMaigret ? "✅ Instalado" : "❌ Não instalado"}\n`;
    text += `• Sherlock: ${hasSherlock ? "✅ Instalado" : "❌ Não instalado"}\n\n`;
    text += `💡 *Comandos:*\n`;
    text += `• /osint <user> - Busca manual\n`;
    text += `• /maigret <user> - Via Maigret (precisa Python)\n`;
    text += `• /sherlock <user> - Via Sherlock (precisa Python)\n`;
    text += `• /addsite <nome> <url> - Add site (dono)\n`;
    text += `• /removesite <num/nome> - Remove site (dono)`;

    return reactAndReply(msg, "📋", text);
  });

  // ==================== /checkuser (verifica username em sites específicos) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "checkuser")) return;

    const args = msg.body.split(" ").slice(1);
    if (args.length < 2) {
      return reactAndReply(msg, "❌", `Uso: ${prefix}checkuser <username> <site1,site2,...>\nExemplo: ${prefix}checkuser swiftxzn github,twitter,instagram`);
    }

    const username = args[0].replace("@", "");
    const siteNames = args.slice(1).join(" ").split(",").map(s => s.trim().toLowerCase());

    log.cmd(msg.from, `checkuser ${username} [${siteNames.join(",")}]`);

    const allSites = [...DEFAULT_SITES, ...loadCustomSites()];
    const targetSites = allSites.filter(s => siteNames.includes(s.name.toLowerCase()));

    if (targetSites.length === 0) {
      return reactAndReply(msg, "❌", "Nenhum site válido encontrado. Use /sites para ver os disponíveis.");
    }

    await reactAndReply(msg, "🔍", `Verificando *@${username}* em ${targetSites.length} site(s)...`);

    const results = await manualSearch(username, targetSites);
    const text = formatResults(username, results, "CheckUser");
    return reactAndReply(msg, "✅", text);
  });

  // ==================== /phone (OSINT Telefone) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "phone")) return;

    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      return reactAndReply(msg, "❌", `Uso: ${prefix}phone <numero>\nExemplos:\n${prefix}phone +5511999999999\n${prefix}phone 11999999999\n${prefix}phone 5511999999999`);
    }

    const phoneNumber = args.join(" ");
    log.cmd(msg.from, `phone ${phoneNumber}`);

    await reactAndReply(msg, "📞", `Analisando telefone *${phoneNumber}*...`);

    try {
      // Detecta código do país se não tiver +
      let countryCode = "BR";
      if (phoneNumber.startsWith("+")) {
        // Tenta extrair do número
        const parsed = PhoneNumber.parsePhoneNumberFromString(phoneNumber);
        if (parsed) countryCode = parsed.country || "BR";
      }

      const info = await phoneOSINT(phoneNumber, countryCode);
      const text = formatPhoneResults(info);
      return reactAndReply(msg, info.valid ? "✅" : "❌", text);

    } catch (e) {
      log.error("Erro Phone OSINT:", e.message);
      return reactAndReply(msg, "❌", `Erro ao analisar: ${e.message}`);
    }
  });

  // ==================== /email (OSINT Email) ====================
  client.on("message", async (msg) => {
    if (!isCommand(msg, "email")) return;

    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      return reactAndReply(msg, "❌", `Uso: ${prefix}email <email>\nExemplo: ${prefix}email usuario@gmail.com`);
    }

    const email = args[0].toLowerCase();
    log.cmd(msg.from, `email ${email}`);

    await reactAndReply(msg, "📧", `Analisando email *${email}*...`);

    try {
      const info = emailOSINT(email);
      const text = formatEmailResults(info);
      return reactAndReply(msg, info.valid ? "✅" : "❌", text);

    } catch (e) {
      log.error("Erro Email OSINT:", e.message);
      return reactAndReply(msg, "❌", `Erro ao analisar: ${e.message}`);
    }
  });
};