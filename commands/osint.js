/**
 * WhatsBot - WhatsApp Bot with AI
 * Copyright (C) 2024 Swiftxzn
 * GNU Affero General Public License v3.0
 */

/**
 * Comandos OSINT: /maigret, /sherlock, /phone, /email, /addsite, /sites
 * Busca de contas por username, telefone e email em múltiplas plataformas
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const log = require("../utils/logger");
const PhoneNumber = require("libphonenumber-js");
const validator = require("validator");
const crypto = require("crypto");

// Arquivo de sites customizados
const CUSTOM_SITES_FILE = path.join(__dirname, "..", "data", "custom-sites.json");
const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

function loadCustomSites() {
  if (fs.existsSync(CUSTOM_SITES_FILE)) {
    try { return JSON.parse(fs.readFileSync(CUSTOM_SITES_FILE, "utf8")); } catch (e) { return []; }
  }
  return [];
}
function saveCustomSites(sites) {
  fs.writeFileSync(CUSTOM_SITES_FILE, JSON.stringify(sites, null, 2), "utf8");
}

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

const PHONE_SITES = [
  { name: "WhatsApp", url: "https://wa.me/{phone}", check: "wa", format: "e164_noplus" },
  { name: "Telegram", url: "https://t.me/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Facebook", url: "https://facebook.com/login/identify?ctx=recover", check: "skip" },
  { name: "Instagram", url: "https://instagram.com/accounts/password/reset", check: "skip" },
  { name: "Google", url: "https://accounts.google.com/signin/recovery", check: "skip" },
  { name: "Microsoft", url: "https://account.live.com/password/reset", check: "skip" },
  { name: "Twitter/X", url: "https://twitter.com/account/begin_password_reset", check: "skip" },
  { name: "LinkedIn", url: "https://linkedin.com/uas/request-password-reset", check: "skip" },
  { name: "Snapchat", url: "https://accounts.snapchat.com/accounts/password_reset", check: "skip" },
  { name: "VK", url: "https://vk.com/restore", check: "skip" },
];

const EMAIL_SITES = [
  { name: "Gravatar", url: "https://en.gravatar.com/{email}", check: "404", format: "md5" },
  { name: "GitHub", url: "https://github.com/{email}", check: "skip" },
  { name: "GitLab", url: "https://gitlab.com/{email}", check: "skip" },
  { name: "Facebook", url: "https://facebook.com/login/identify?ctx=recover", check: "skip" },
  { name: "Instagram", url: "https://instagram.com/accounts/password/reset", check: "skip" },
  { name: "Twitter/X", url: "https://twitter.com/account/begin_password_reset", check: "skip" },
  { name: "LinkedIn", url: "https://linkedin.com/uas/request-password-reset", check: "skip" },
  { name: "Google", url: "https://accounts.google.com/signin/recovery", check: "skip" },
  { name: "Microsoft", url: "https://account.live.com/password/reset", check: "skip" },
  { name: "Snapchat", url: "https://accounts.snapchat.com/accounts/password_reset", check: "skip" },
  { name: "Pinterest", url: "https://pinterest.com/password/reset/", check: "skip" },
  { name: "Spotify", url: "https://spotify.com/account/password-reset", check: "skip" },
  { name: "Netflix", url: "https://netflix.com/loginhelp", check: "skip" },
  { name: "Steam", url: "https://store.steampowered.com/account/password", check: "skip" },
  { name: "Adobe", url: "https://account.adobe.com/plans", check: "skip" },
];

function checkPythonTool(tool) {
  try { execSync(`${tool} --version`, { stdio: "ignore" }); return true; } catch (e) { return false; }
}

async function runMaigret(username, options = {}) {
  const { timeout = 180000 } = options;
  const outputDir = `maigret_${username}_${Date.now()}`;
  try {
    const args = [
      username, "--json", `${outputDir}/report.json`, "--pdf", `${outputDir}/report.pdf`,
      "--html", `${outputDir}/report.html`, "--txt", `${outputDir}/report.txt`,
      "--csv", `${outputDir}/report.csv`, "--timeout", "30", "--no-color", "--no-progressbar",
      "--folderoutput", outputDir,
    ];
    if (options.top) args.push("--top", options.top.toString());
    execSync(`maigret ${args.join(" ")}`, { timeout, encoding: "utf8", maxBuffer: 1024 * 1024 * 50 });
    const files = { json: null, pdf: null, html: null, txt: null, csv: null, screenshots: [] };
    if (fs.existsSync(outputDir)) {
      const items = fs.readdirSync(outputDir, { withFileTypes: true });
      for (const item of items) {
        const fullPath = path.join(outputDir, item.name);
        if (item.isFile()) {
          if (item.name.endsWith(".json")) files.json = fullPath;
          else if (item.name.endsWith(".pdf")) files.pdf = fullPath;
          else if (item.name.endsWith(".html")) files.html = fullPath;
          else if (item.name.endsWith(".txt")) files.txt = fullPath;
          else if (item.name.endsWith(".csv")) files.csv = fullPath;
          else if (item.name.match(/\.(png|jpg|jpeg|webp)$/i)) files.screenshots.push(fullPath);
        } else if (item.isDirectory() && item.name === "screenshots") {
          const shots = fs.readdirSync(fullPath);
          files.screenshots = shots.map(s => path.join(fullPath, s));
        }
      }
    }
    let data = null;
    if (files.json && fs.existsSync(files.json)) data = JSON.parse(fs.readFileSync(files.json, "utf8"));
    return { data, files, outputDir };
  } catch (e) {
    if (fs.existsSync(outputDir)) fs.rmSync(outputDir, { recursive: true, force: true });
    throw e;
  }
}

async function runSherlock(username, options = {}) {
  const { timeout = 120000 } = options;
  try {
    execSync(`sherlock "${username}" --json sherlock_result.json --timeout 30`, { timeout, encoding: "utf8", maxBuffer: 1024 * 1024 * 10 });
    if (fs.existsSync("sherlock_result.json")) {
      const data = JSON.parse(fs.readFileSync("sherlock_result.json", "utf8"));
      fs.unlinkSync("sherlock_result.json");
      return data;
    }
    return null;
  } catch (e) { if (fs.existsSync("sherlock_result.json")) fs.unlinkSync("sherlock_result.json"); throw e; }
}

async function manualSearch(username, sites) {
  const results = { found: [], notFound: [], errors: [] };
  for (const site of sites) {
    try {
      const url = site.url.replace("{username}", encodeURIComponent(username));
      if (site.check === "skip") { results.notFound.push({ site: site.name, url, reason: "Requer autenticação/API" }); continue; }
      const controller = new AbortController(); const timeoutId = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(url, { method: "HEAD", signal: controller.signal, redirect: "follow" });
        clearTimeout(timeoutId);
        if (response.ok || response.status === 403 || response.status === 429) results.found.push({ site: site.name, url, status: response.status });
        else if (response.status === 404) results.notFound.push({ site: site.name, url, status: 404 });
        else results.found.push({ site: site.name, url, status: response.status });
      } catch (fetchErr) { clearTimeout(timeoutId); results.errors.push({ site: site.name, url, error: fetchErr.message }); }
    } catch (e) { results.errors.push({ site: site.name, url: site.url, error: e.message }); }
  }
  return results;
}

function formatResults(username, results, toolName) {
  const { found = [], notFound = [], errors = [] } = results;
  const total = found.length + notFound.length + errors.length;
  let text = `🔍 *${toolName} - Resultados para: @${username}*\n\n`;
  if (found.length > 0) {
    text += `✅ *Encontrados (${found.length}):*\n`;
    found.slice(0, 20).forEach((r, i) => { text += `${i + 1}. ${r.site} - ${r.url}\n`; });
    if (found.length > 20) text += `... e mais ${found.length - 20} resultados\n`; text += "\n";
  }
  if (notFound.length > 0 && found.length === 0) {
    text += `❌ *Não encontrados em ${notFound.length} sites*\n`;
    notFound.slice(0, 10).forEach(r => { text += `• ${r.site}\n`; });
    if (notFound.length > 10) text += `... e mais ${notFound.length - 10}\n`; text += "\n";
  }
  if (errors.length > 0) { text += `⚠️ *Erros (${errors.length}):* Sites que não puderam ser verificados\n\n`; }
  text += `📊 Total verificado: ${total} sites\n⏱️ ${new Date().toLocaleTimeString("pt-BR")}`;
  return text;
}

async function sendMaigretFiles(msg, files, username) {
  const { MessageMedia } = require("whatsapp-web.js");
  try {
    if (files.pdf && fs.existsSync(files.pdf)) { await msg.reply(MessageMedia.fromFilePath(files.pdf), undefined, { caption: `📄 *Relatório Maigret - PDF*\n👤 @${username}` }); }
    if (files.html && fs.existsSync(files.html)) { await msg.reply(MessageMedia.fromFilePath(files.html), undefined, { caption: `🌐 *Relatório Maigret - HTML*\n👤 @${username}` }); }
    if (files.txt && fs.existsSync(files.txt)) { await msg.reply(MessageMedia.fromFilePath(files.txt), undefined, { caption: `📝 *Relatório Maigret - TXT*\n👤 @${username}` }); }
    if (files.csv && fs.existsSync(files.csv)) { await msg.reply(MessageMedia.fromFilePath(files.csv), undefined, { caption: `📊 *Dados Maigret - CSV*\n👤 @${username}` }); }
    if (files.json && fs.existsSync(files.json)) { await msg.reply(MessageMedia.fromFilePath(files.json), undefined, { caption: `🔧 *Dados Maigret - JSON*\n👤 @${username}` }); }
    if (files.screenshots && files.screenshots.length > 0) {
      const maxScreens = 10;
      for (let i = 0; i < Math.min(files.screenshots.length, maxScreens); i++) {
        if (fs.existsSync(files.screenshots[i])) {
          await msg.reply(MessageMedia.fromFilePath(files.screenshots[i]), undefined, { caption: `📸 *Screenshot ${i + 1}*\n👤 @${username}` });
        }
      }
      if (files.screenshots.length > maxScreens) await require("./utils/logger").info(`... mais ${files.screenshots.length - maxScreens} screenshots`);
    }
  } catch (e) { log.error("Erro ao enviar arquivos Maigret:", e.message); }
}

// ==================== PHONE OSINT (Busca contas) ====================
async function manualPhoneSearch(phoneNumber) {
  const phone = PhoneNumber.parsePhoneNumberFromString(phoneNumber);
  if (!phone || !phone.isValid()) return { valid: false, error: "Número inválido" };
  const e164 = phone.format("E.164"); const e164NoPlus = e164.replace("+", "");
  const results = { found: [], notFound: [], errors: [] };
  try {
    const waUrl = `https://wa.me/${e164NoPlus}`;
    const controller = new AbortController(); const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(waUrl, { method: "HEAD", signal: controller.signal }); clearTimeout(timeoutId);
    if (response.ok || response.status === 403) results.found.push({ site: "WhatsApp", url: waUrl, status: response.status, method: "wa.me link" });
    else results.notFound.push({ site: "WhatsApp", url: waUrl, status: response.status });
  } catch (e) { results.errors.push({ site: "WhatsApp", error: e.message }); }
  if (checkPythonTool("phoneinfoga")) {
    try {
      const piResult = JSON.parse(execSync(`phoneinfoga scan -n "${e164}" --json`, { timeout: 60000, encoding: "utf8", maxBuffer: 1024 * 1024 * 5 }));
      if (piResult.sources) for (const s of piResult.sources) results.found.push({ site: `PhoneInfoga: ${s.name}`, url: s.url, info: s.raw });
    } catch (e) { results.errors.push({ site: "PhoneInfoga", error: e.message }); }
  }
  for (const site of PHONE_SITES.slice(3)) {
    try {
      const controller = new AbortController(); const timeoutId = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(site.url, { method: "HEAD", signal: controller.signal }); clearTimeout(timeoutId);
      if (response.ok || response.status === 403 || response.status === 429) results.found.push({ site: `${site.name} (recovery)`, url: site.url, status: response.status, note: "Página de recovery" });
      else results.notFound.push({ site: `${site.name} (recovery)`, url: site.url });
    } catch (e) { results.errors.push({ site: site.name, error: e.message }); }
  }
  const typeNames = { FIXED_LINE: "Fixo", MOBILE: "Celular", FIXED_LINE_OR_MOBILE: "Fixo ou Celular", TOLL_FREE: "0800/Gratuito", PREMIUM_RATE: "Premium", SHARED_COST: "Custo compartilhado", VOIP: "VoIP", PERSONAL_NUMBER: "Número pessoal", PAGER: "Pager", UAN: "UAN", VOICEMAIL: "Voicemail", UNKNOWN: "Desconhecido" };
  const type = PhoneNumber.getNumberType(phone) || "DESCONHECIDO";
  return {
    valid: true, phone: e164, country: phone.getCountry(), type: typeNames[type] || type,
    carrier: phone.getCarrierCode() || "Não identificado", timezone: phone.getTimezone() || [],
    formatted: { international: phone.formatInternational(), national: phone.formatNational(), e164: phone.format("E.164"), rfc3966: phone.format("RFC3966") },
    searchResults: results,
  };
}

async function checkHaveIBeenPwned(email) {
  try {
    const sha1 = crypto.createHash("sha1").update(email.toLowerCase()).digest("hex").toUpperCase();
    const prefix = sha1.substring(0, 5); const suffix = sha1.substring(5);
    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
    if (response.ok) { const data = await response.text(); for (const line of data.split("\n")) { const [h, c] = line.split(":"); if (h === suffix) return { pwned: true, count: parseInt(c) }; } }
    return { pwned: false, count: 0 };
  } catch (e) { return { pwned: null, error: e.message }; }
}

async function checkEmailDomain(email) {
  try {
    const domain = email.split("@")[1];
    const response = await fetch(`https://dns.google/resolve?name=${domain}&type=MX`);
    if (response.ok) { const data = await response.json(); return { hasMX: data.Answer && data.Answer.length > 0, mx: data.Answer }; }
  } catch (e) {}
  return { hasMX: false };
}

async function manualEmailSearch(email) {
  if (!validator.isEmail(email)) return { valid: false, error: "Email inválido" };
  const results = { found: [], notFound: [], errors: [] };
  try {
    const hash = crypto.createHash("md5").update(email.toLowerCase().trim()).digest("hex");
    const gravatarUrl = `https://www.gravatar.com/avatar/${hash}?d=404`;
    const controller = new AbortController(); const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(gravatarUrl, { method: "HEAD", signal: controller.signal }); clearTimeout(timeoutId);
    if (response.ok) results.found.push({ site: "Gravatar", url: `https://gravatar.com/${hash}`, method: "MD5 hash", note: "Avatar público" });
    else if (response.status === 404) results.notFound.push({ site: "Gravatar", url: gravatarUrl, note: "Sem avatar" });
  } catch (e) { results.errors.push({ site: "Gravatar", error: e.message }); }
  try {
    const hibp = await checkHaveIBeenPwned(email);
    if (hibp.pwned === true) results.found.push({ site: "HaveIBeenPwned", url: "https://haveibeenpwned.com", note: `Encontrado em ${hibp.count} vazamento(s)` });
    else if (hibp.pwned === false) results.notFound.push({ site: "HaveIBeenPwned", note: "Não em vazamentos" });
  } catch (e) { results.errors.push({ site: "HaveIBeenPwned", error: e.message }); }
  try {
    const domainCheck = await checkEmailDomain(email);
    if (domainCheck.hasMX) results.found.push({ site: "DNS/MX Check", note: "Domínio tem MX válidos", mx: domainCheck.mx?.map(r => r.data).slice(0, 3) || [] });
    else results.notFound.push({ site: "DNS/MX Check", note: "Sem MX válidos" });
  } catch (e) { results.errors.push({ site: "DNS/MX Check", error: e.message }); }
  for (const site of EMAIL_SITES) {
    try {
      const controller = new AbortController(); const timeoutId = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(site.url, { method: "HEAD", signal: controller.signal }); clearTimeout(timeoutId);
      if (response.ok || response.status === 403 || response.status === 429) results.found.push({ site: `${site.name} (recovery)`, url: site.url, status: response.status, note: "Página de recovery" });
      else results.notFound.push({ site: `${site.name} (recovery)`, url: site.url });
    } catch (e) { results.errors.push({ site: site.name, error: e.message }); }
  }
  if (checkPythonTool("social-analyzer")) {
    try {
      const data = JSON.parse(execSync(`social-analyzer --email "${email}" --json`, { timeout: 120000, encoding: "utf8", maxBuffer: 1024 * 1024 * 10 }));
      if (data.profiles) for (const p of data.profiles) results.found.push({ site: `Social-Analyzer: ${p.name}`, url: p.url, note: p.metadata });
    } catch (e) { results.errors.push({ site: "Social-Analyzer", error: e.message }); }
  }
  const [localPart, domain] = email.split("@");
  return { valid: true, email, localPart, domain, searchResults: results, hasPlus: localPart.includes("+"), baseEmail: localPart.split("+")[0] + "@" + domain };
}

function formatPhoneResults(phoneInfo) {
  if (!phoneInfo.valid) return `❌ *Telefone Inválido*\n\n${phoneInfo.error}`;
  const { searchResults, ...info } = phoneInfo; const { found = [], notFound = [], errors = [] } = searchResults;
  const typeEmoji = { "Celular": "📱", "Fixo": "☎️", "VoIP": "🌐", "0800/Gratuito": "🆓", "Premium": "💎", "Desconhecido": "❓" };
  const emoji = typeEmoji[info.type] || "📞";
  let text = `${emoji} *OSINT Telefone - Busca de Contas*\n\n📞 *Número:* ${info.formatted.international}\n📍 *País:* ${info.country} (${info.type})\n🏢 *Operadora:* ${info.carrier}\n\n`;
  if (found.length > 0) {
    text += `✅ *Possíveis contas/encontrados (${found.length}):*\n`;
    found.slice(0, 15).forEach((r, i) => { text += `${i + 1}. ${r.site}${r.url ? ` - ${r.url}` : ""}${r.note ? ` (${r.note})` : ""}\n`; });
    if (found.length > 15) text += `... e mais ${found.length - 15}\n`; text += "\n";
  }
  if (notFound.length > 0 && found.length === 0) text += `❌ *Sem contas confirmadas em ${notFound.length} sites*\n_Nota: A maioria dos sites não expõe busca por telefone por privacidade_\n\n`;
  if (errors.length > 0) text += `⚠️ *Erros (${errors.length})*\n\n`;
  text += `🔗 *Links diretos:*\n• WhatsApp: https://wa.me/${info.formatted.e164.replace("+", "")}\n• Telegram: https://t.me/${info.formatted.e164.replace("+", "")}\n\n`;
  text += `💡 *Dica:* Use PhoneInfoga para busca profunda:\n\`docker run -p 8080:8080 phoneinfoga/phoneinfoga\``;
  return text;
}

function formatEmailResults(emailInfo) {
  if (!emailInfo.valid) return `❌ *Email Inválido*\n\n${emailInfo.error}`;
  const { searchResults, ...info } = emailInfo; const { found = [], notFound = [], errors = [] } = searchResults;
  let text = `📧 *OSINT Email - Busca de Contas*\n\n✉️ *Email:* \`${info.email}\`\n🔧 *Domínio:* ${info.domain}\n`;
  if (info.hasPlus) text += `➕ *Subaddressing:* \`${info.baseEmail}\`\n\n`;
  if (found.length > 0) {
    text += `✅ *Contas/Vazamentos encontrados (${found.length}):*\n`;
    found.slice(0, 15).forEach((r, i) => { text += `${i + 1}. ${r.site}${r.url ? ` - ${r.url}` : ""}${r.note ? ` (${r.note})` : ""}\n`; });
    if (found.length > 15) text += `... e mais ${found.length - 15}\n`; text += "\n";
  }
  if (notFound.length > 0 && found.length === 0) text += `ℹ️ *Nenhum vazamento/avatar público encontrado*\n_Isso é bom! Significa que o email não está em bases públicas_\n\n`;
  if (errors.length > 0) text += `⚠️ *Erros (${errors.length})*\n\n`;
  text += `💡 *Ferramentas recomendadas:*\n• Social-Analyzer: \`pip3 install social-analyzer\`\n• Holehe: \`pip3 install holehe\` (busca email em 120+ sites)\n• HaveIBeenPwned: https://haveibeenpwned.com\n`;
  return text;
}

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, isOwner, saveConfig }) => {
  const hasMaigret = checkPythonTool("maigret");
  const hasSherlock = checkPythonTool("sherlock");
  log.info(`OSINT: Maigret ${hasMaigret ? "✅" : "❌"}, Sherlock ${hasSherlock ? "✅" : "❌"}`);

  // /maigret
  client.on("message", async (msg) => {
    if (!isCommand(msg, "maigret")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Uso: ${prefix}maigret <username>\nExemplo: ${prefix}maigret swiftxzn`);
    const username = args[0].replace("@", "");
    log.cmd(msg.from, `maigret ${username}`);
    await reactAndReply(msg, "🔍", `Buscando *@${username}* com Maigret...\n⏳ 2-3 min.\n📄 Gerando PDF, HTML, JSON, screenshots...`);
    try {
      let results;
      if (hasMaigret) {
        const maigretResult = await runMaigret(username, { top: 100 });
        results = maigretResult.data;
        if (maigretResult.files) await sendMaigretFiles(msg, maigretResult.files, username);
        if (maigretResult.outputDir && fs.existsSync(maigretResult.outputDir)) fs.rmSync(maigretResult.outputDir, { recursive: true, force: true });
      } else {
        const sites = [...DEFAULT_SITES, ...loadCustomSites()];
        results = await manualSearch(username, sites);
      }
      if (!results) throw new Error("Nenhum resultado");
      return reactAndReply(msg, "✅", formatResults(username, results, "Maigret"));
    } catch (e) { log.error("Erro Maigret:", e.message); return reactAndReply(msg, "❌", `Erro: ${e.message}\n\nDica: pip3 install maigret`); }
  });

  // /sherlock
  client.on("message", async (msg) => {
    if (!isCommand(msg, "sherlock")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Uso: ${prefix}sherlock <username>\nExemplo: ${prefix}sherlock swiftxzn`);
    const username = args[0].replace("@", "");
    log.cmd(msg.from, `sherlock ${username}`);
    await reactAndReply(msg, "🕵️", `Buscando *@${username}* com Sherlock...\n⏳ 1-2 min.`);
    try {
      let results;
      if (hasSherlock) results = await runSherlock(username);
      else { const sites = [...DEFAULT_SITES, ...loadCustomSites()]; results = await manualSearch(username, sites); }
      if (!results) throw new Error("Nenhum resultado");
      return reactAndReply(msg, "✅", formatResults(username, results, "Sherlock"));
    } catch (e) { log.error("Erro Sherlock:", e.message); return reactAndReply(msg, "❌", `Erro: ${e.message}\n\nDica: pip3 install sherlock-project`); }
  });

  // /osint
  client.on("message", async (msg) => {
    if (!isCommand(msg, "osint")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Uso: ${prefix}osint <username>\nExemplo: ${prefix}osint swiftxzn`);
    const username = args[0].replace("@", "");
    log.cmd(msg.from, `osint ${username}`);
    await reactAndReply(msg, "🔎", `Busca OSINT *@${username}*...\n🔍 Maigret + 🕵️ Sherlock\n⏳ Aguarde...`);
    try {
      const sites = [...DEFAULT_SITES, ...loadCustomSites()];
      const results = await manualSearch(username, sites);
      return reactAndReply(msg, "✅", formatResults(username, results, "OSINT (Manual)"));
    } catch (e) { log.error("Erro OSINT:", e.message); return reactAndReply(msg, "❌", `Erro: ${e.message}`); }
  });

  // /phone (busca contas por telefone)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "phone")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Uso: ${prefix}phone <numero>\nEx: ${prefix}phone +5511999999999`);
    const phoneNumber = args.join(" ");
    log.cmd(msg.from, `phone ${phoneNumber}`);
    await reactAndReply(msg, "📞", `Buscando contas para *${phoneNumber}*...`);
    try {
      const info = await manualPhoneSearch(phoneNumber);
      return reactAndReply(msg, info.valid ? "✅" : "❌", formatPhoneResults(info));
    } catch (e) { log.error("Erro Phone OSINT:", e.message); return reactAndReply(msg, "❌", `Erro: ${e.message}`); }
  });

  // /email (busca contas por email)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "email")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Uso: ${prefix}email <email>\nEx: ${prefix}email user@gmail.com`);
    const email = args[0].toLowerCase();
    log.cmd(msg.from, `email ${email}`);
    await reactAndReply(msg, "📧", `Buscando contas para *${email}*...`);
    try {
      const info = await manualEmailSearch(email);
      return reactAndReply(msg, info.valid ? "✅" : "❌", formatEmailResults(info));
    } catch (e) { log.error("Erro Email OSINT:", e.message); return reactAndReply(msg, "❌", `Erro: ${e.message}`); }
  });

  // /addsite (dono)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "addsite") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args.length < 2) return reactAndReply(msg, "❌", `Uso: ${prefix}addsite <nome> <url>\nEx: ${prefix}addsite MeuSite https://site.com/user/{username}`);
    const name = args[0], url = args[1];
    if (!url.includes("{username}")) return reactAndReply(msg, "❌", "URL deve conter {username}");
    const customSites = loadCustomSites();
    if (customSites.find(s => s.name.toLowerCase() === name.toLowerCase())) return reactAndReply(msg, "❌", `Site "${name}" já existe`);
    customSites.push({ name, url, check: "404", addedBy: owner.name, addedAt: new Date().toISOString() });
    saveCustomSites(customSites);
    log.config("CustomSite", `Adicionado: ${name}`);
    return reactAndReply(msg, "✅", `Site adicionado:\n📌 *${name}*\n🔗 ${url}`);
  });

  // /removesite (dono)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "removesite") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      const customSites = loadCustomSites();
      if (!customSites.length) return reactAndReply(msg, "📭", "Nenhum site personalizado");
      let list = "🗑️ *Sites personalizados:*\n\n"; customSites.forEach((s, i) => { list += `${i + 1}. ${s.name} - ${s.url}\n`; });
      return reactAndReply(msg, "📋", list + `\nUse: ${prefix}removesite <num/nome>`);
    }
    const customSites = loadCustomSites();
    let index = parseInt(args[0]) - 1;
    if (isNaN(index)) index = customSites.findIndex(s => s.name.toLowerCase() === args[0].toLowerCase());
    if (index < 0 || index >= customSites.length) return reactAndReply(msg, "❌", "Site não encontrado");
    const removed = customSites.splice(index, 1)[0];
    saveCustomSites(customSites);
    log.config("CustomSite", `Removido: ${removed.name}`);
    return reactAndReply(msg, "✅", `Removido: *${removed.name}*`);
  });

  // /sites
  client.on("message", async (msg) => {
    if (!isCommand(msg, "sites")) return;
    const customSites = loadCustomSites();
    let text = `📋 *Sites Configurados*\n\n🔧 *Padrão (${DEFAULT_SITES.length}):*\n`;
    DEFAULT_SITES.slice(0, 15).forEach(s => { text += `• ${s.name}\n`; });
    if (DEFAULT_SITES.length > 15) text += `... +${DEFAULT_SITES.length - 15}\n`;
    text += `\n👤 *Personalizados (${customSites.length}):*\n`;
    if (!customSites.length) text += "Nenhum. Use /addsite\n";
    else customSites.forEach((s, i) => { text += `${i + 1}. ${s.name} - ${s.url}\n`; });
    text += `\n🛠️ *Python Tools:*\n• Maigret: ${hasMaigret ? "✅" : "❌"}\n• Sherlock: ${hasSherlock ? "✅" : "❌"}\n• PhoneInfoga: ${checkPythonTool("phoneinfoga") ? "✅" : "❌"}\n• Social-Analyzer: ${checkPythonTool("social-analyzer") ? "✅" : "❌"}\n\n💡 *Comandos:*\n• /maigret /sherlock /osint <user>\n• /phone <numero> /email <email>\n• /addsite /removesite /sites`;
    return reactAndReply(msg, "📋", text);
  });

  // /checkuser
  client.on("message", async (msg) => {
    if (!isCommand(msg, "checkuser")) return;
    const args = msg.body.split(" ").slice(1);
    if (args.length < 2) return reactAndReply(msg, "❌", `Uso: ${prefix}checkuser <user> <site1,site2>\nEx: ${prefix}checkuser swiftxzn github,twitter`);
    const username = args[0].replace("@", "");
    const siteNames = args.slice(1).join(" ").split(",").map(s => s.trim().toLowerCase());
    log.cmd(msg.from, `checkuser ${username} [${siteNames.join(",")}]`);
    const allSites = [...DEFAULT_SITES, ...loadCustomSites()];
    const targetSites = allSites.filter(s => siteNames.includes(s.name.toLowerCase()));
    if (!targetSites.length) return reactAndReply(msg, "❌", "Sites inválidos. Use /sites");
    await reactAndReply(msg, "🔍", `Verificando *@${username}* em ${targetSites.length} site(s)...`);
    const results = await manualSearch(username, targetSites);
    return reactAndReply(msg, "✅", formatResults(username, results, "CheckUser"));
  });
};