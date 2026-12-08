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
  // Desenvolvimento & Código
  { name: "GitHub", url: "https://github.com/{username}", check: "404" },
  { name: "GitLab", url: "https://gitlab.com/{username}", check: "404" },
  { name: "Bitbucket", url: "https://bitbucket.org/{username}", check: "404" },
  { name: "CodePen", url: "https://codepen.io/{username}", check: "404" },
  { name: "JSFiddle", url: "https://jsfiddle.net/user/{username}", check: "404" },
  { name: "Replit", url: "https://replit.com/@{username}", check: "404" },
  { name: "Stack Overflow", url: "https://stackoverflow.com/users/{username}", check: "404" },
  { name: "Stack Exchange", url: "https://stackexchange.com/users/{username}", check: "404" },
  { name: "Dev.to", url: "https://dev.to/{username}", check: "404" },
  { name: "Hashnode", url: "https://{username}.hashnode.dev", check: "404" },
  { name: "Product Hunt", url: "https://producthunt.com/@{username}", check: "404" },
  { name: "Hacker News", url: "https://news.ycombinator.com/user?id={username}", check: "404" },
  { name: "CTO.ai", url: "https://cto.ai/@{username}", check: "404" },
  { name: "Glitch", url: "https://glitch.com/@{username}", check: "404" },
  { name: "CodeSandbox", url: "https://codesandbox.io/u/{username}", check: "404" },
  { name: "Vercel", url: "https://vercel.com/{username}", check: "404" },
  { name: "Netlify", url: "https://app.netlify.com/teams/{username}", check: "skip" },
  { name: "Heroku", url: "https://dashboard.heroku.com/apps/{username}", check: "skip" },
  { name: "Docker Hub", url: "https://hub.docker.com/u/{username}", check: "404" },
  { name: "npm", url: "https://www.npmjs.com/~{username}", check: "404" },
  { name: "PyPI", url: "https://pypi.org/user/{username}", check: "404" },
  { name: "Crates.io", url: "https://crates.io/users/{username}", check: "404" },
  { name: "Packagist", url: "https://packagist.org/users/{username}", check: "404" },
  { name: "RubyGems", url: "https://rubygems.org/profiles/{username}", check: "404" },
  { name: "CocoaPods", url: "https://cocoapods.org/users/{username}", check: "404" },

  // Redes Sociais Principais
  { name: "Twitter/X", url: "https://x.com/{username}", check: "404" },
  { name: "Instagram", url: "https://instagram.com/{username}", check: "404" },
  { name: "Facebook", url: "https://facebook.com/{username}", check: "skip" },
  { name: "LinkedIn", url: "https://linkedin.com/in/{username}", check: "404" },
  { name: "Reddit", url: "https://reddit.com/user/{username}", check: "404" },
  { name: "YouTube", url: "https://youtube.com/@{username}", check: "404" },
  { name: "TikTok", url: "https://tiktok.com/@{username}", check: "404" },
  { name: "Telegram", url: "https://t.me/{username}", check: "404" },
  { name: "Snapchat", url: "https://snapchat.com/add/{username}", check: "404" },
  { name: "Pinterest", url: "https://pinterest.com/{username}", check: "404" },
  { name: "Tumblr", url: "https://{username}.tumblr.com", check: "404" },
  { name: "Mastodon", url: "https://mastodon.social/@{username}", check: "404" },
  { name: "Bluesky", url: "https://bsky.app/profile/{username}", check: "404" },
  { name: "Threads", url: "https://threads.net/@{username}", check: "skip" },
  { name: "VK", url: "https://vk.com/{username}", check: "404" },
  { name: "OK.ru", url: "https://ok.ru/{username}", check: "404" },
  { name: "Weibo", url: "https://weibo.com/{username}", check: "skip" },
  { name: "Douyin", url: "https://douyin.com/user/{username}", check: "skip" },
  { name: "Xiaohongshu", url: "https://xiaohongshu.com/user/{username}", check: "skip" },
  { name: "KakaoTalk", url: "https://pf.kakao.com/{username}", check: "skip" },
  { name: "Line", url: "https://line.me/ti/p/{username}", check: "skip" },

  // Conteúdo & Blogging
  { name: "Medium", url: "https://medium.com/@{username}", check: "404" },
  { name: "Substack", url: "https://{username}.substack.com", check: "404" },
  { name: "Ghost", url: "https://{username}.ghost.io", check: "404" },
  { name: "WordPress.com", url: "https://{username}.wordpress.com", check: "404" },
  { name: "Blogger", url: "https://{username}.blogspot.com", check: "404" },
  { name: "Wix", url: "https://{username}.wixsite.com", check: "404" },
  { name: "Squarespace", url: "https://{username}.squarespace.com", check: "404" },
  { name: "Notion", url: "https://{username}.notion.site", check: "404" },
  { name: "Beehiiv", url: "https://{username}.beehiiv.com", check: "404" },
  { name: "Buttondown", url: "https://buttondown.email/{username}", check: "404" },
  { name: "Revue", url: "https://www.getrevue.co/profile/{username}", check: "404" },
  { name: "Write.as", url: "https://write.as/{username}", check: "404" },
  { name: "Telegra.ph", url: "https://telegra.ph/{username}", check: "404" },

  // Design & Criativo
  { name: "Behance", url: "https://behance.net/{username}", check: "404" },
  { name: "Dribbble", url: "https://dribbble.com/{username}", check: "404" },
  { name: "Figma", url: "https://figma.com/@{username}", check: "404" },
  { name: "Adobe Portfolio", url: "https://{username}.adobe.com", check: "404" },
  { name: "500px", url: "https://500px.com/{username}", check: "404" },
  { name: "Flickr", url: "https://flickr.com/people/{username}", check: "404" },
  { name: "Unsplash", url: "https://unsplash.com/@{username}", check: "404" },
  { name: "Pexels", url: "https://pexels.com/@{username}", check: "404" },
  { name: "DeviantArt", url: "https://{username}.deviantart.com", check: "404" },
  { name: "ArtStation", url: "https://artstation.com/{username}", check: "404" },
  { name: "Cargo Collective", url: "https://cargocollective.com/{username}", check: "404" },
  { name: "Ello", url: "https://ello.co/{username}", check: "404" },
  { name: "VSCO", url: "https://vsco.co/{username}", check: "404" },
  { name: "EyeEm", url: "https://eyeem.com/u/{username}", check: "404" },

  // Áudio & Vídeo
  { name: "SoundCloud", url: "https://soundcloud.com/{username}", check: "404" },
  { name: "Spotify", url: "https://open.spotify.com/user/{username}", check: "skip" },
  { name: "Bandcamp", url: "https://{username}.bandcamp.com", check: "404" },
  { name: "Mixcloud", url: "https://mixcloud.com/{username}", check: "404" },
  { name: "Audius", url: "https://audius.co/{username}", check: "404" },
  { name: "HearThis", url: "https://hearthis.at/{username}", check: "404" },
  { name: "Twitch", url: "https://twitch.tv/{username}", check: "404" },
  { name: "Vimeo", url: "https://vimeo.com/{username}", check: "404" },
  { name: "Dailymotion", url: "https://dailymotion.com/{username}", check: "404" },
  { name: "PeerTube", url: "https://peertube.social/@{username}", check: "404" },
  { name: "Rumble", url: "https://rumble.com/user/{username}", check: "404" },
  { name: "Odysee", url: "https://odysee.com/@{username}", check: "404" },
  { name: "Bilibili", url: "https://space.bilibili.com/{username}", check: "skip" },

  // Gaming
  { name: "Steam", url: "https://steamcommunity.com/id/{username}", check: "404" },
  { name: "Xbox", url: "https://xboxgamertag.com/search/{username}", check: "404" },
  { name: "PlayStation", url: "https://psnprofiles.com/{username}", check: "404" },
  { name: "Epic Games", url: "https://epicgames.com/id/{username}", check: "skip" },
  { name: "Battle.net", url: "https://battle.net/{username}", check: "skip" },
  { name: "Origin/EA", url: "https://ea.com/profile/{username}", check: "skip" },
  { name: "GOG", url: "https://gog.com/u/{username}", check: "404" },
  { name: "Itch.io", url: "https://{username}.itch.io", check: "404" },
  { name: "GameJolt", url: "https://gamejolt.com/@{username}", check: "404" },
  { name: "ModDB", url: "https://moddb.com/members/{username}", check: "404" },
  { name: "Speedrun.com", url: "https://speedrun.com/user/{username}", check: "404" },
  { name: "RetroAchievements", url: "https://retroachievements.org/user/{username}", check: "404" },
  { name: "Chess.com", url: "https://chess.com/member/{username}", check: "404" },
  { name: "Lichess", url: "https://lichess.org/@/{username}", check: "404" },
  { name: "Roblox", url: "https://roblox.com/users/{username}/profile", check: "404" },
  { name: "Minecraft", url: "https://namemc.com/profile/{username}", check: "404" },

  // Mensageria & Comunicação
  { name: "Discord", url: "https://discord.com/users/{username}", check: "skip" },
  { name: "Telegram", url: "https://t.me/{username}", check: "404" },
  { name: "Signal", url: "https://signal.me/{username}", check: "skip" },
  { name: "Wire", url: "https://wire.com/{username}", check: "skip" },
  { name: "Threema", url: "https://threema.id/{username}", check: "skip" },
  { name: "Keybase", url: "https://keybase.io/{username}", check: "404" },
  { name: "Matrix", url: "https://matrix.to/#/@{username}:matrix.org", check: "skip" },
  { name: "Element", url: "https://app.element.io/{username}", check: "skip" },

  // E-commerce & Marketplace
  { name: "Etsy", url: "https://etsy.com/shop/{username}", check: "404" },
  { name: "eBay", url: "https://ebay.com/usr/{username}", check: "404" },
  { name: "Amazon", url: "https://amazon.com/shop/{username}", check: "skip" },
  { name: "Mercado Livre", url: "https://perfil.mercadolivre.com.br/{username}", check: "404" },
  { name: "OLX", url: "https://olx.com.br/perfil/{username}", check: "404" },
  { name: "Depop", url: "https://depop.com/{username}", check: "404" },
  { name: "Poshmark", url: "https://poshmark.com/closet/{username}", check: "404" },
  { name: "Vinted", url: "https://vinted.com/{username}", check: "404" },
  { name: "Grailed", url: "https://grailed.com/{username}", check: "404" },
  { name: "StockX", url: "https://stockx.com/{username}", check: "skip" },

  // Finanças & Crypto
  { name: "Binance", url: "https://binance.com/{username}", check: "skip" },
  { name: "Coinbase", url: "https://coinbase.com/{username}", check: "skip" },
  { name: "Kraken", url: "https://kraken.com/{username}", check: "skip" },
  { name: "Bybit", url: "https://bybit.com/{username}", check: "skip" },
  { name: "OpenSea", url: "https://opensea.io/{username}", check: "404" },
  { name: "Rarible", url: "https://rarible.com/{username}", check: "404" },
  { name: "Foundation", url: "https://foundation.app/{username}", check: "404" },
  { name: "Zora", url: "https://zora.co/{username}", check: "404" },
  { name: "Uniswap", url: "https://app.uniswap.org/{username}", check: "skip" },
  { name: "Etherscan", url: "https://etherscan.io/address/{username}", check: "404" },

  // Educação & Conhecimento
  { name: "Coursera", url: "https://coursera.org/user/{username}", check: "skip" },
  { name: "edX", url: "https://edx.org/u/{username}", check: "skip" },
  { name: "Udemy", url: "https://udemy.com/user/{username}", check: "skip" },
  { name: "Skillshare", url: "https://skillshare.com/{username}", check: "skip" },
  { name: "Khan Academy", url: "https://khanacademy.org/profile/{username}", check: "skip" },
  { name: "Duolingo", url: "https://duolingo.com/{username}", check: "404" },
  { name: "Codecademy", url: "https://codecademy.com/{username}", check: "skip" },
  { name: "freeCodeCamp", url: "https://freecodecamp.org/{username}", check: "404" },
  { name: "LeetCode", url: "https://leetcode.com/{username}", check: "404" },
  { name: "HackerRank", url: "https://hackerrank.com/{username}", check: "404" },
  { name: "Codeforces", url: "https://codeforces.com/profile/{username}", check: "404" },
  { name: "AtCoder", url: "https://atcoder.jp/users/{username}", check: "404" },
  { name: "TopCoder", url: "https://topcoder.com/members/{username}", check: "404" },
  { name: "CodeSignal", url: "https://codesignal.com/{username}", check: "skip" },
  { name: "Exercism", url: "https://exercism.org/profiles/{username}", check: "404" },

  // Documentos & Produtividade
  { name: "Notion", url: "https://notion.so/{username}", check: "404" },
  { name: "Obsidian", url: "https://obsidian.md/{username}", check: "skip" },
  { name: "Roam Research", url: "https://roamresearch.com/{username}", check: "skip" },
  { name: "Logseq", url: "https://logseq.com/{username}", check: "skip" },
  { name: "Trello", url: "https://trello.com/{username}", check: "404" },
  { name: "GitHub Projects", url: "https://github.com/orgs/{username}/projects", check: "skip" },
  { name: "Jira", url: "https://{username}.atlassian.net", check: "skip" },
  { name: "Asana", url: "https://app.asana.com/{username}", check: "skip" },
  { name: "Monday.com", url: "https://{username}.monday.com", check: "skip" },
  { name: "ClickUp", url: "https://app.clickup.com/{username}", check: "skip" },
  { name: "Airtable", url: "https://airtable.com/{username}", check: "skip" },
  { name: "Coda", url: "https://coda.io/{username}", check: "skip" },

  // Outros
  { name: "Gravatar", url: "https://gravatar.com/{username}", check: "404" },
  { name: "About.me", url: "https://about.me/{username}", check: "404" },
  { name: "Linktree", url: "https://linktr.ee/{username}", check: "404" },
  { name: "Bio.link", url: "https://bio.link/{username}", check: "404" },
  { name: "Carrd", url: "https://{username}.carrd.co", check: "404" },
  { name: "Taplink", url: "https://taplink.cc/{username}", check: "404" },
  { name: "Koji", url: "https://koji.app/@{username}", check: "404" },
  { name: "Buy Me a Coffee", url: "https://buymeacoffee.com/{username}", check: "404" },
  { name: "Ko-fi", url: "https://ko-fi.com/{username}", check: "404" },
  { name: "Patreon", url: "https://patreon.com/{username}", check: "404" },
  { name: "Ko-fi", url: "https://ko-fi.com/{username}", check: "404" },
  { name: "Liberapay", url: "https://liberapay.com/{username}", check: "404" },
  { name: "OpenCollective", url: "https://opencollective.com/{username}", check: "404" },
  { name: "Gumroad", url: "https://gumroad.com/{username}", check: "404" },
  { name: "Lemon Squeezy", url: "https://lemonsqueezy.com/{username}", check: "404" },
];

const PHONE_SITES = [
  // Mensageria Direta
  { name: "WhatsApp", url: "https://wa.me/{phone}", check: "wa", format: "e164_noplus" },
  { name: "Telegram", url: "https://t.me/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Signal", url: "https://signal.me/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Viber", url: "https://viber.click/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Line", url: "https://line.me/R/ti/p/{phone}", check: "skip", format: "e164_noplus" },
  { name: "WeChat", url: "https://weixin.qq.com/{phone}", check: "skip", format: "e164_noplus" },
  { name: "KakaoTalk", url: "https://pf.kakao.com/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Threema", url: "https://threema.id/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Wire", url: "https://wire.com/{phone}", check: "skip", format: "e164_noplus" },
  { name: "Session", url: "https://getsession.org/{phone}", check: "skip", format: "e164_noplus" },

  // Recovery / Login por Telefone
  { name: "Facebook", url: "https://facebook.com/login/identify?ctx=recover", check: "skip" },
  { name: "Instagram", url: "https://instagram.com/accounts/password/reset", check: "skip" },
  { name: "Google", url: "https://accounts.google.com/signin/recovery", check: "skip" },
  { name: "Microsoft", url: "https://account.live.com/password/reset", check: "skip" },
  { name: "Twitter/X", url: "https://twitter.com/account/begin_password_reset", check: "skip" },
  { name: "LinkedIn", url: "https://linkedin.com/uas/request-password-reset", check: "skip" },
  { name: "Snapchat", url: "https://accounts.snapchat.com/accounts/password_reset", check: "skip" },
  { name: "VK", url: "https://vk.com/restore", check: "skip" },
  { name: "TikTok", url: "https://tiktok.com/password/reset", check: "skip" },
  { name: "Pinterest", url: "https://pinterest.com/password/reset/", check: "skip" },
  { name: "Reddit", url: "https://reddit.com/password/reset", check: "skip" },
  { name: "Twitch", url: "https://twitch.tv/password/reset", check: "skip" },
  { name: "Discord", url: "https://discord.com/forgot", check: "skip" },
  { name: "Steam", url: "https://store.steampowered.com/account/password", check: "skip" },
  { name: "Battle.net", url: "https://battle.net/support/article/7643", check: "skip" },
  { name: "Epic Games", url: "https://epicgames.com/id/password/reset", check: "skip" },
  { name: "Origin/EA", url: "https://ea.com/password/reset", check: "skip" },
  { name: "Ubisoft", url: "https://account.ubisoft.com/password/reset", check: "skip" },
  { name: "GOG", url: "https://gog.com/user/forgot_password", check: "skip" },
  { name: "Amazon", url: "https://amazon.com/ap/forgotpassword", check: "skip" },
  { name: "eBay", url: "https://signin.ebay.com/ws/eBayISAPI.dll?ForgotPassword", check: "skip" },
  { name: "PayPal", url: "https://paypal.com/signin/forgot", check: "skip" },
  { name: "Stripe", url: "https://dashboard.stripe.com/password/reset", check: "skip" },
  { name: "Shopify", url: "https://accounts.shopify.com/password/reset", check: "skip" },
  { name: "GitHub", url: "https://github.com/password_reset", check: "skip" },
  { name: "GitLab", url: "https://gitlab.com/users/password/new", check: "skip" },
  { name: "Bitbucket", url: "https://bitbucket.org/account/password/reset", check: "skip" },
  { name: "Docker Hub", url: "https://hub.docker.com/forgot-password", check: "skip" },
  { name: "Netlify", url: "https://app.netlify.com/user/password/reset", check: "skip" },
  { name: "Vercel", url: "https://vercel.com/password/reset", check: "skip" },
  { name: "Heroku", url: "https://id.heroku.com/password/reset", check: "skip" },
  { name: "DigitalOcean", url: "https://cloud.digitalocean.com/password/reset", check: "skip" },
  { name: "Linode", url: "https://login.linode.com/password/reset", check: "skip" },
  { name: "Cloudflare", url: "https://dash.cloudflare.com/password/reset", check: "skip" },
  { name: "Namecheap", url: "https://namecheap.com/password/reset", check: "skip" },
  { name: "GoDaddy", url: "https://godaddy.com/password/reset", check: "skip" },
  { name: "Cloudinary", url: "https://cloudinary.com/password/reset", check: "skip" },
  { name: "Firebase", url: "https://console.firebase.google.com/password/reset", check: "skip" },
  { name: "Supabase", url: "https://supabase.com/password/reset", check: "skip" },
  { name: "PlanetScale", url: "https://planetscale.com/password/reset", check: "skip" },
  { name: "Railway", url: "https://railway.app/password/reset", check: "skip" },
  { name: "Render", url: "https://render.com/password/reset", check: "skip" },
  { name: "Fly.io", url: "https://fly.io/password/reset", check: "skip" },

  // Bancos & Fintech (Brasil)
  { name: "Nubank", url: "https://nubank.com.br/recuperar-senha", check: "skip" },
  { name: "Inter", url: "https://inter.co/recuperar-senha", check: "skip" },
  { name: "C6 Bank", url: "https://c6bank.com.br/recuperar-senha", check: "skip" },
  { name: "Neon", url: "https://neon.com.br/recuperar-senha", check: "skip" },
  { name: "Next", url: "https://next.me/recuperar-senha", check: "skip" },
  { name: "PicPay", url: "https://picpay.com/recuperar-senha", check: "skip" },
  { name: "Mercado Pago", url: "https://mercadopago.com.br/recuperar-senha", check: "skip" },
  { name: "RecargaPay", url: "https://recargapay.com.br/recuperar-senha", check: "skip" },
  { name: "99Pay", url: "https://99pay.com.br/recuperar-senha", check: "skip" },
  { name: "Itaú", url: "https://itau.com.br/recuperar-senha", check: "skip" },
  { name: "Bradesco", url: "https://bradesco.com.br/recuperar-senha", check: "skip" },
  { name: "Santander", url: "https://santander.com.br/recuperar-senha", check: "skip" },
  { name: "Banco do Brasil", url: "https://bb.com.br/recuperar-senha", check: "skip" },
  { name: "Caixa", url: "https://caixa.gov.br/recuperar-senha", check: "skip" },
  { name: "BTG Pactual", url: "https://btgpactual.com/recuperar-senha", check: "skip" },
  { name: "XP Investimentos", url: "https://xpi.com.br/recuperar-senha", check: "skip" },
  { name: "Rico", url: "https://rico.com.vc/recuperar-senha", check: "skip" },
  { name: "Clear", url: "https://clear.com.br/recuperar-senha", check: "skip" },
  { name: "Easynvest", url: "https://easynvest.com.br/recuperar-senha", check: "skip" },
  { name: "Modalmais", url: "https://modalmais.com.br/recuperar-senha", check: "skip" },

  // Redes Sociais com Login por SMS
  { name: "Tinder", url: "https://tinder.com/login", check: "skip" },
  { name: "Bumble", url: "https://bumble.com/login", check: "skip" },
  { name: "Hinge", url: "https://hinge.co/login", check: "skip" },
  { name: "Happn", url: "https://happn.com/login", check: "skip" },
  { name: "Grindr", url: "https://grindr.com/login", check: "skip" },
  { name: "OkCupid", url: "https://okcupid.com/login", check: "skip" },
  { name: "Match.com", url: "https://match.com/login", check: "skip" },
  { name: "Plenty of Fish", url: "https://pof.com/login", check: "skip" },

  // Serviços de Entrega & Transporte
  { name: "iFood", url: "https://ifood.com.br/recuperar-senha", check: "skip" },
  { name: "Rappi", url: "https://rappi.com.br/recuperar-senha", check: "skip" },
  { name: "Uber", url: "https://uber.com/password/reset", check: "skip" },
  { name: "99", url: "https://99app.com/recuperar-senha", check: "skip" },
  { name: "Cabify", url: "https://cabify.com/recuperar-senha", check: "skip" },
  { name: "Loggi", url: "https://loggi.com/recuperar-senha", check: "skip" },
  { name: "James", url: "https://james.com.br/recuperar-senha", check: "skip" },
  { name: "Zoom", url: "https://zoom.us/forgot_password", check: "skip" },
  { name: "Microsoft Teams", url: "https://teams.microsoft.com/password/reset", check: "skip" },
  { name: "Slack", url: "https://slack.com/password/reset", check: "skip" },
  { name: "Notion", url: "https://notion.so/password/reset", check: "skip" },
  { name: "Figma", url: "https://figma.com/password/reset", check: "skip" },
  { name: "Canva", url: "https://canva.com/password/reset", check: "skip" },
  { name: "Miro", url: "https://miro.com/password/reset", check: "skip" },
  { name: "Trello", url: "https://trello.com/password/reset", check: "skip" },
  { name: "Asana", url: "https://asana.com/password/reset", check: "skip" },
  { name: "Jira", url: "https://id.atlassian.com/password/reset", check: "skip" },
  { name: "Confluence", url: "https://id.atlassian.com/password/reset", check: "skip" },
  { name: "Bitbucket", url: "https://bitbucket.org/account/password/reset", check: "skip" },
  { name: "Jenkins", url: "https://jenkins.io/password/reset", check: "skip" },
  { name: "CircleCI", url: "https://circleci.com/password/reset", check: "skip" },
  { name: "Travis CI", url: "https://travis-ci.com/password/reset", check: "skip" },
  { name: "GitHub Actions", url: "https://github.com/password_reset", check: "skip" },
  { name: "GitLab CI", url: "https://gitlab.com/users/password/new", check: "skip" },
  { name: "Vercel", url: "https://vercel.com/password/reset", check: "skip" },
  { name: "Netlify", url: "https://app.netlify.com/user/password/reset", check: "skip" },
  { name: "AWS", url: "https://aws.amazon.com/password/reset", check: "skip" },
  { name: "Google Cloud", url: "https://cloud.google.com/password/reset", check: "skip" },
  { name: "Azure", url: "https://azure.microsoft.com/password/reset", check: "skip" },
];

const EMAIL_SITES = [
  // Gravatar / Avatar público
  { name: "Gravatar", url: "https://en.gravatar.com/{email}", check: "404", format: "md5" },
  { name: "Libravatar", url: "https://seccdn.libravatar.org/avatar/{email}", check: "404", format: "md5" },

  // Desenvolvimento & Código
  { name: "GitHub", url: "https://github.com/{email}", check: "skip" },
  { name: "GitLab", url: "https://gitlab.com/{email}", check: "skip" },
  { name: "Bitbucket", url: "https://bitbucket.org/{email}", check: "skip" },
  { name: "SourceForge", url: "https://sourceforge.net/u/{email}", check: "skip" },
  { name: "Stack Overflow", url: "https://stackoverflow.com/users/{email}", check: "skip" },
  { name: "Stack Exchange", url: "https://stackexchange.com/users/{email}", check: "skip" },
  { name: "Dev.to", url: "https://dev.to/{email}", check: "skip" },
  { name: "Hashnode", url: "https://hashnode.com/@{email}", check: "skip" },
  { name: "Product Hunt", url: "https://producthunt.com/@{email}", check: "skip" },
  { name: "Hacker News", url: "https://news.ycombinator.com/user?id={email}", check: "skip" },
  { name: "CodePen", url: "https://codepen.io/{email}", check: "skip" },
  { name: "JSFiddle", url: "https://jsfiddle.net/user/{email}", check: "skip" },
  { name: "Replit", url: "https://replit.com/@{email}", check: "skip" },
  { name: "CodeSandbox", url: "https://codesandbox.io/u/{email}", check: "skip" },
  { name: "Vercel", url: "https://vercel.com/{email}", check: "skip" },
  { name: "Netlify", url: "https://app.netlify.com/teams/{email}", check: "skip" },
  { name: "Heroku", url: "https://dashboard.heroku.com/apps/{email}", check: "skip" },
  { name: "Docker Hub", url: "https://hub.docker.com/u/{email}", check: "skip" },
  { name: "npm", url: "https://www.npmjs.com/~{email}", check: "skip" },
  { name: "PyPI", url: "https://pypi.org/user/{email}", check: "skip" },
  { name: "Crates.io", url: "https://crates.io/users/{email}", check: "skip" },
  { name: "Packagist", url: "https://packagist.org/users/{email}", check: "skip" },
  { name: "RubyGems", url: "https://rubygems.org/profiles/{email}", check: "skip" },
  { name: "CocoaPods", url: "https://cocoapods.org/users/{email}", check: "skip" },

  // Redes Sociais Principais
  { name: "Facebook", url: "https://facebook.com/login/identify?ctx=recover", check: "skip" },
  { name: "Instagram", url: "https://instagram.com/accounts/password/reset", check: "skip" },
  { name: "Twitter/X", url: "https://twitter.com/account/begin_password_reset", check: "skip" },
  { name: "LinkedIn", url: "https://linkedin.com/uas/request-password-reset", check: "skip" },
  { name: "Reddit", url: "https://reddit.com/password/reset", check: "skip" },
  { name: "YouTube", url: "https://youtube.com/account/recovery", check: "skip" },
  { name: "TikTok", url: "https://tiktok.com/password/reset", check: "skip" },
  { name: "Snapchat", url: "https://accounts.snapchat.com/accounts/password_reset", check: "skip" },
  { name: "Pinterest", url: "https://pinterest.com/password/reset/", check: "skip" },
  { name: "Tumblr", url: "https://tumblr.com/password/reset", check: "skip" },
  { name: "Mastodon", url: "https://mastodon.social/auth/password/new", check: "skip" },
  { name: "Bluesky", url: "https://bsky.app/password/reset", check: "skip" },
  { name: "Threads", url: "https://threads.net/password/reset", check: "skip" },
  { name: "VK", url: "https://vk.com/restore", check: "skip" },
  { name: "OK.ru", url: "https://ok.ru/recover", check: "skip" },

  // Google / Microsoft / Apple
  { name: "Google", url: "https://accounts.google.com/signin/recovery", check: "skip" },
  { name: "Microsoft", url: "https://account.live.com/password/reset", check: "skip" },
  { name: "Apple ID", url: "https://iforgot.apple.com", check: "skip" },
  { name: "Yahoo", url: "https://login.yahoo.com/forgot", check: "skip" },
  { name: "AOL", url: "https://login.aol.com/forgot", check: "skip" },
  { name: "ProtonMail", url: "https://account.proton.me/password/reset", check: "skip" },
  { name: "Tutanota", url: "https://tutanota.com/password/reset", check: "skip" },
  { name: "Zoho Mail", url: "https://accounts.zoho.com/password/reset", check: "skip" },
  { name: "GMX", url: "https://gmx.com/password/reset", check: "skip" },
  { name: "Mail.com", url: "https://mail.com/password/reset", check: "skip" },
  { name: "Yandex", url: "https://passport.yandex.com/password/reset", check: "skip" },
  { name: "Mail.ru", url: "https://mail.ru/password/reset", check: "skip" },
  { name: "Rambler", url: "https://rambler.ru/password/reset", check: "skip" },

  // Streaming & Entretenimento
  { name: "Netflix", url: "https://netflix.com/loginhelp", check: "skip" },
  { name: "Spotify", url: "https://spotify.com/account/password-reset", check: "skip" },
  { name: "Twitch", url: "https://twitch.tv/password/reset", check: "skip" },
  { name: "YouTube", url: "https://youtube.com/account/recovery", check: "skip" },
  { name: "Disney+", url: "https://disneyplus.com/password/reset", check: "skip" },
  { name: "HBO Max", url: "https://hbomax.com/password/reset", check: "skip" },
  { name: "Amazon Prime", url: "https://amazon.com/ap/forgotpassword", check: "skip" },
  { name: "Apple TV+", url: "https://tv.apple.com/password/reset", check: "skip" },
  { name: "Paramount+", url: "https://paramountplus.com/password/reset", check: "skip" },
  { name: "Peacock", url: "https://peacocktv.com/password/reset", check: "skip" },
  { name: "Crunchyroll", url: "https://crunchyroll.com/password/reset", check: "skip" },
  { name: "Funimation", url: "https://funimation.com/password/reset", check: "skip" },
  { name: "Deezer", url: "https://deezer.com/password/reset", check: "skip" },
  { name: "Tidal", url: "https://tidal.com/password/reset", check: "skip" },
  { name: "SoundCloud", url: "https://soundcloud.com/password/reset", check: "skip" },
  { name: "Audible", url: "https://audible.com/password/reset", check: "skip" },
  { name: "Kindle", url: "https://kindle.com/password/reset", check: "skip" },

  // Gaming
  { name: "Steam", url: "https://store.steampowered.com/account/password", check: "skip" },
  { name: "Xbox", url: "https://xbox.com/password/reset", check: "skip" },
  { name: "PlayStation", url: "https://psnprofiles.com/password/reset", check: "skip" },
  { name: "Epic Games", url: "https://epicgames.com/id/password/reset", check: "skip" },
  { name: "Battle.net", url: "https://battle.net/support/article/7643", check: "skip" },
  { name: "Origin/EA", url: "https://ea.com/password/reset", check: "skip" },
  { name: "Ubisoft", url: "https://account.ubisoft.com/password/reset", check: "skip" },
  { name: "GOG", url: "https://gog.com/user/forgot_password", check: "skip" },
  { name: "Itch.io", url: "https://itch.io/password/reset", check: "skip" },
  { name: "GameJolt", url: "https://gamejolt.com/password/reset", check: "skip" },
  { name: "Roblox", url: "https://roblox.com/password/reset", check: "skip" },
  { name: "Minecraft", url: "https://minecraft.net/password/reset", check: "skip" },
  { name: "Riot Games", url: "https://riotgames.com/password/reset", check: "skip" },
  { name: "Blizzard", url: "https://battle.net/support/article/7643", check: "skip" },
  { name: "Discord", url: "https://discord.com/forgot", check: "skip" },
  { name: "Chess.com", url: "https://chess.com/password/reset", check: "skip" },
  { name: "Lichess", url: "https://lichess.org/password/reset", check: "skip" },

  // E-commerce & Marketplace
  { name: "Amazon", url: "https://amazon.com/ap/forgotpassword", check: "skip" },
  { name: "eBay", url: "https://signin.ebay.com/ws/eBayISAPI.dll?ForgotPassword", check: "skip" },
  { name: "Mercado Livre", url: "https://mercadolivre.com.br/recuperar-senha", check: "skip" },
  { name: "OLX", url: "https://olx.com.br/recuperar-senha", check: "skip" },
  { name: "Etsy", url: "https://etsy.com/password/reset", check: "skip" },
  { name: "AliExpress", url: "https://aliexpress.com/password/reset", check: "skip" },
  { name: "Shopee", url: "https://shopee.com.br/password/reset", check: "skip" },
  { name: "Magalu", url: "https://magazineluiza.com.br/password/reset", check: "skip" },
  { name: "Americanas", url: "https://americanas.com.br/password/reset", check: "skip" },
  { name: "Submarino", url: "https://submarino.com.br/password/reset", check: "skip" },
  { name: "Shoptime", url: "https://shoptime.com.br/password/reset", check: "skip" },
  { name: "Casas Bahia", url: "https://casasbahia.com.br/password/reset", check: "skip" },
  { name: "Extra", url: "https://extra.com.br/password/reset", check: "skip" },
  { name: "Ponto Frio", url: "https://pontofrio.com.br/password/reset", check: "skip" },
  { name: "Depop", url: "https://depop.com/password/reset", check: "skip" },
  { name: "Poshmark", url: "https://poshmark.com/password/reset", check: "skip" },
  { name: "Vinted", url: "https://vinted.com/password/reset", check: "skip" },
  { name: "Grailed", url: "https://grailed.com/password/reset", check: "skip" },
  { name: "StockX", url: "https://stockx.com/password/reset", check: "skip" },
  { name: "GOAT", url: "https://goat.com/password/reset", check: "skip" },

  // Fintech & Bancos (Brasil)
  { name: "Nubank", url: "https://nubank.com.br/recuperar-senha", check: "skip" },
  { name: "Inter", url: "https://inter.co/recuperar-senha", check: "skip" },
  { name: "C6 Bank", url: "https://c6bank.com.br/recuperar-senha", check: "skip" },
  { name: "Neon", url: "https://neon.com.br/recuperar-senha", check: "skip" },
  { name: "Next", url: "https://next.me/recuperar-senha", check: "skip" },
  { name: "PicPay", url: "https://picpay.com/recuperar-senha", check: "skip" },
  { name: "Mercado Pago", url: "https://mercadopago.com.br/recuperar-senha", check: "skip" },
  { name: "RecargaPay", url: "https://recargapay.com.br/recuperar-senha", check: "skip" },
  { name: "99Pay", url: "https://99pay.com.br/recuperar-senha", check: "skip" },
  { name: "Itaú", url: "https://itau.com.br/recuperar-senha", check: "skip" },
  { name: "Bradesco", url: "https://bradesco.com.br/recuperar-senha", check: "skip" },
  { name: "Santander", url: "https://santander.com.br/recuperar-senha", check: "skip" },
  { name: "Banco do Brasil", url: "https://bb.com.br/recuperar-senha", check: "skip" },
  { name: "Caixa", url: "https://caixa.gov.br/recuperar-senha", check: "skip" },
  { name: "BTG Pactual", url: "https://btgpactual.com/recuperar-senha", check: "skip" },
  { name: "XP Investimentos", url: "https://xpi.com.br/recuperar-senha", check: "skip" },
  { name: "Rico", url: "https://rico.com.vc/recuperar-senha", check: "skip" },
  { name: "Clear", url: "https://clear.com.br/recuperar-senha", check: "skip" },
  { name: "Easynvest", url: "https://easynvest.com.br/recuperar-senha", check: "skip" },
  { name: "Modalmais", url: "https://modalmais.com.br/recuperar-senha", check: "skip" },
  { name: "PayPal", url: "https://paypal.com/signin/forgot", check: "skip" },
  { name: "Stripe", url: "https://dashboard.stripe.com/password/reset", check: "skip" },
  { name: "PagSeguro", url: "https://pagseguro.uol.com.br/password/reset", check: "skip" },
  { name: "Stone", url: "https://stone.com.br/password/reset", check: "skip" },
  { name: "Cielo", url: "https://cielo.com.br/password/reset", check: "skip" },
  { name: "Rede", url: "https://rede.com.br/password/reset", check: "skip" },

  // Crypto & Web3
  { name: "Binance", url: "https://binance.com/password/reset", check: "skip" },
  { name: "Coinbase", url: "https://coinbase.com/password/reset", check: "skip" },
  { name: "Kraken", url: "https://kraken.com/password/reset", check: "skip" },
  { name: "Bybit", url: "https://bybit.com/password/reset", check: "skip" },
  { name: "OKX", url: "https://okx.com/password/reset", check: "skip" },
  { name: "KuCoin", url: "https://kucoin.com/password/reset", check: "skip" },
  { name: "Gate.io", url: "https://gate.io/password/reset", check: "skip" },
  { name: "MetaMask", url: "https://metamask.io/password/reset", check: "skip" },
  { name: "Trust Wallet", url: "https://trustwallet.com/password/reset", check: "skip" },
  { name: "OpenSea", url: "https://opensea.io/password/reset", check: "skip" },
  { name: "Rarible", url: "https://rarible.com/password/reset", check: "skip" },
  { name: "Foundation", url: "https://foundation.app/password/reset", check: "skip" },
  { name: "Uniswap", url: "https://uniswap.org/password/reset", check: "skip" },

  // Educação
  { name: "Coursera", url: "https://coursera.org/password/reset", check: "skip" },
  { name: "edX", url: "https://edx.org/password/reset", check: "skip" },
  { name: "Udemy", url: "https://udemy.com/password/reset", check: "skip" },
  { name: "Skillshare", url: "https://skillshare.com/password/reset", check: "skip" },
  { name: "Khan Academy", url: "https://khanacademy.org/password/reset", check: "skip" },
  { name: "Duolingo", url: "https://duolingo.com/password/reset", check: "skip" },
  { name: "Codecademy", url: "https://codecademy.com/password/reset", check: "skip" },
  { name: "freeCodeCamp", url: "https://freecodecamp.org/password/reset", check: "skip" },
  { name: "LeetCode", url: "https://leetcode.com/password/reset", check: "skip" },
  { name: "HackerRank", url: "https://hackerrank.com/password/reset", check: "skip" },
  { name: "Codeforces", url: "https://codeforces.com/password/reset", check: "skip" },
  { name: "AtCoder", url: "https://atcoder.jp/password/reset", check: "skip" },
  { name: "Pluralsight", url: "https://pluralsight.com/password/reset", check: "skip" },
  { name: "LinkedIn Learning", url: "https://linkedin.com/learning/password/reset", check: "skip" },

  // Produtividade & SaaS
  { name: "Notion", url: "https://notion.so/password/reset", check: "skip" },
  { name: "Obsidian", url: "https://obsidian.md/password/reset", check: "skip" },
  { name: "Roam Research", url: "https://roamresearch.com/password/reset", check: "skip" },
  { name: "Logseq", url: "https://logseq.com/password/reset", check: "skip" },
  { name: "Trello", url: "https://trello.com/password/reset", check: "skip" },
  { name: "Asana", url: "https://asana.com/password/reset", check: "skip" },
  { name: "Monday.com", url: "https://monday.com/password/reset", check: "skip" },
  { name: "ClickUp", url: "https://clickup.com/password/reset", check: "skip" },
  { name: "Jira", url: "https://id.atlassian.com/password/reset", check: "skip" },
  { name: "Confluence", url: "https://id.atlassian.com/password/reset", check: "skip" },
  { name: "Bitbucket", url: "https://bitbucket.org/account/password/reset", check: "skip" },
  { name: "Slack", url: "https://slack.com/password/reset", check: "skip" },
  { name: "Microsoft Teams", url: "https://teams.microsoft.com/password/reset", check: "skip" },
  { name: "Zoom", url: "https://zoom.us/forgot_password", check: "skip" },
  { name: "Google Meet", url: "https://meet.google.com/password/reset", check: "skip" },
  { name: "Figma", url: "https://figma.com/password/reset", check: "skip" },
  { name: "Canva", url: "https://canva.com/password/reset", check: "skip" },
  { name: "Miro", url: "https://miro.com/password/reset", check: "skip" },
  { name: "Airtable", url: "https://airtable.com/password/reset", check: "skip" },
  { name: "Coda", url: "https://coda.io/password/reset", check: "skip" },
  { name: "Notion", url: "https://notion.so/password/reset", check: "skip" },
  { name: "GitHub", url: "https://github.com/password_reset", check: "skip" },
  { name: "GitLab", url: "https://gitlab.com/users/password/new", check: "skip" },
  { name: "Bitbucket", url: "https://bitbucket.org/account/password/reset", check: "skip" },
  { name: "Vercel", url: "https://vercel.com/password/reset", check: "skip" },
  { name: "Netlify", url: "https://app.netlify.com/user/password/reset", check: "skip" },
  { name: "Cloudflare", url: "https://dash.cloudflare.com/password/reset", check: "skip" },
  { name: "AWS", url: "https://aws.amazon.com/password/reset", check: "skip" },
  { name: "Google Cloud", url: "https://cloud.google.com/password/reset", check: "skip" },
  { name: "Azure", url: "https://azure.microsoft.com/password/reset", check: "skip" },
  { name: "DigitalOcean", url: "https://cloud.digitalocean.com/password/reset", check: "skip" },
  { name: "Linode", url: "https://login.linode.com/password/reset", check: "skip" },
  { name: "Vultr", url: "https://vultr.com/password/reset", check: "skip" },
  { name: "Heroku", url: "https://id.heroku.com/password/reset", check: "skip" },
  { name: "Railway", url: "https://railway.app/password/reset", check: "skip" },
  { name: "Render", url: "https://render.com/password/reset", check: "skip" },
  { name: "Fly.io", url: "https://fly.io/password/reset", check: "skip" },
  { name: "Supabase", url: "https://supabase.com/password/reset", check: "skip" },
  { name: "PlanetScale", url: "https://planetscale.com/password/reset", check: "skip" },
  { name: "MongoDB Atlas", url: "https://cloud.mongodb.com/password/reset", check: "skip" },
  { name: "Redis Cloud", url: "https://redis.cloud/password/reset", check: "skip" },
  { name: "Firebase", url: "https://console.firebase.google.com/password/reset", check: "skip" },

  // Delivery & Transporte
  { name: "iFood", url: "https://ifood.com.br/recuperar-senha", check: "skip" },
  { name: "Rappi", url: "https://rappi.com.br/recuperar-senha", check: "skip" },
  { name: "Uber", url: "https://uber.com/password/reset", check: "skip" },
  { name: "99", url: "https://99app.com/recuperar-senha", check: "skip" },
  { name: "Cabify", url: "https://cabify.com/recuperar-senha", check: "skip" },
  { name: "Loggi", url: "https://loggi.com/recuperar-senha", check: "skip" },
  { name: "James", url: "https://james.com.br/recuperar-senha", check: "skip" },
  { name: "Correios", url: "https://correios.com.br/password/reset", check: "skip" },
  { name: "Jadlog", url: "https://jadlog.com.br/password/reset", check: "skip" },

  // Namoro & Social
  { name: "Tinder", url: "https://tinder.com/login", check: "skip" },
  { name: "Bumble", url: "https://bumble.com/login", check: "skip" },
  { name: "Hinge", url: "https://hinge.co/login", check: "skip" },
  { name: "Happn", url: "https://happn.com/login", check: "skip" },
  { name: "Grindr", url: "https://grindr.com/login", check: "skip" },
  { name: "OkCupid", url: "https://okcupid.com/login", check: "skip" },
  { name: "Match.com", url: "https://match.com/login", check: "skip" },
  { name: "Plenty of Fish", url: "https://pof.com/login", check: "skip" },
  { name: "Badoo", url: "https://badoo.com/login", check: "skip" },
  { name: "Inner Circle", url: "https://theinnercircle.co/login", check: "skip" },
  { name: "Raya", url: "https://raya.app/login", check: "skip" },

  // Design & Criativo
  { name: "Behance", url: "https://behance.net/password/reset", check: "skip" },
  { name: "Dribbble", url: "https://dribbble.com/password/reset", check: "skip" },
  { name: "Figma", url: "https://figma.com/password/reset", check: "skip" },
  { name: "Adobe", url: "https://account.adobe.com/password/reset", check: "skip" },
  { name: "Canva", url: "https://canva.com/password/reset", check: "skip" },
  { name: "Pinterest", url: "https://pinterest.com/password/reset/", check: "skip" },
  { name: "500px", url: "https://500px.com/password/reset", check: "skip" },
  { name: "Flickr", url: "https://flickr.com/password/reset", check: "skip" },
  { name: "Unsplash", url: "https://unsplash.com/password/reset", check: "skip" },
  { name: "ArtStation", url: "https://artstation.com/password/reset", check: "skip" },
  { name: "DeviantArt", url: "https://deviantart.com/password/reset", check: "skip" },

  // Outros
  { name: "OpenSea", url: "https://opensea.io/password/reset", check: "skip" },
  { name: "Patreon", url: "https://patreon.com/password/reset", check: "skip" },
  { name: "Ko-fi", url: "https://ko-fi.com/password/reset", check: "skip" },
  { name: "Buy Me a Coffee", url: "https://buymeacoffee.com/password/reset", check: "skip" },
  { name: "Gumroad", url: "https://gumroad.com/password/reset", check: "skip" },
  { name: "Lemon Squeezy", url: "https://lemonsqueezy.com/password/reset", check: "skip" },
  { name: "Substack", url: "https://substack.com/password/reset", check: "skip" },
  { name: "Ghost", url: "https://ghost.org/password/reset", check: "skip" },
  { name: "Medium", url: "https://medium.com/password/reset", check: "skip" },
  { name: "WordPress.com", url: "https://wordpress.com/password/reset", check: "skip" },
];

// Configuração do Python para Windows
function getPythonConfig() {
  if (process.platform !== "win32") return { python: "python3", env: process.env };
  return {
    python: `C:\\Users\\Administrator\\AppData\\Local\\Python\\bin\\python.exe`,
    env: { ...process.env, PYTHONPATH: `C:\\Users\\Administrator\\AppData\\Local\\Python\\pythoncore-3.15-64\\Lib\\site-packages` }
  };
}

function checkPythonTool(tool) {
  try {
    const { python, env } = getPythonConfig();
    execSync(`"${python}" -m ${tool} --version`, { stdio: "ignore", env });
    return true;
  } catch (e) { return false; }
}

async function runPythonTool(tool, args, options = {}) {
  const { timeout = 180000, maxBuffer = 1024 * 1024 * 50 } = options;
  const { python, env } = getPythonConfig();
  const cmd = `"${python}" -m ${tool} ${args.join(" ")}`;
  return execSync(cmd, { timeout, encoding: "utf8", maxBuffer, env });
}

async function runMaigret(username, options = {}) {
  const { timeout = 180000, top = 100 } = options;
  const outputDir = `maigret_${username}_${Date.now()}`;
  try {
    // Maigret v0.6+ usa --json {simple|ndjson} para formato, --folderoutput para pasta
    const args = [
      username,
      "--json", "simple",
      "--folderoutput", outputDir,
      "--timeout", "30",
      "--no-color",
      "--no-progressbar",
      "--top", top.toString(),
    ];
    // Flags para gerar relatórios (formato simples)
    args.push("--pdf", "--html", "--txt", "--csv");
    await runPythonTool("maigret", args, { timeout });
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
    // Sherlock não precisa de pandas se usarmos --no-pandas
    await runPythonTool("sherlock", [username, "--json", "sherlock_result.json", "--timeout", "30", "--no-pandas"], { timeout });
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
  let text = `*RESULTADO DA BUSCA*
_Ferramenta: ${toolName}_
_Perfil pesquisado: @${username}_
`;
  if (found.length > 0) {
    text += `\n> *PERFIS ENCONTRADOS (${found.length})*\n\n`;
    found.slice(0, 20).forEach((r) => {
      text += `• *${r.site}*\n  ${r.url}\n`;
    });
    if (found.length > 20) text += `• E mais ${found.length - 20} resultados\n`;
  }
  if (notFound.length > 0 && found.length === 0) {
    text += `\n> *NENHUM PERFIL IDENTIFICADO*\n\n`;
    notFound.slice(0, 10).forEach((r) => {
      text += `• ${r.site}\n`;
    });
    if (notFound.length > 10) text += `• E mais ${notFound.length - 10} sites\n`;
  }
  if (errors.length > 0) {
    text += `\n> *VERIFICAÇÕES INCOMPLETAS*\n\n${errors.length} site(s) não puderam ser consultados.`;
  }
  text += `\n\n──────────────\nVerificações concluídas: ${total}\nHorário: ${new Date().toLocaleTimeString("pt-BR")}`;
  return text;
}

async function sendMaigretFiles(msg, files, username) {
  const { MessageMedia } = require("whatsapp-web.js");
  try {
    if (files.pdf && fs.existsSync(files.pdf)) { await msg.reply(MessageMedia.fromFilePath(files.pdf), undefined, { caption: `*Relatório Maigret — PDF*\nPerfil: @${username}` }); }
    if (files.html && fs.existsSync(files.html)) { await msg.reply(MessageMedia.fromFilePath(files.html), undefined, { caption: `*Relatório Maigret — HTML*\nPerfil: @${username}` }); }
    if (files.txt && fs.existsSync(files.txt)) { await msg.reply(MessageMedia.fromFilePath(files.txt), undefined, { caption: `*Relatório Maigret — TXT*\nPerfil: @${username}` }); }
    if (files.csv && fs.existsSync(files.csv)) { await msg.reply(MessageMedia.fromFilePath(files.csv), undefined, { caption: `*Dados Maigret — CSV*\nPerfil: @${username}` }); }
    if (files.json && fs.existsSync(files.json)) { await msg.reply(MessageMedia.fromFilePath(files.json), undefined, { caption: `*Dados Maigret — JSON*\nPerfil: @${username}` }); }
    if (files.screenshots && files.screenshots.length > 0) {
      const maxScreens = 10;
      for (let i = 0; i < Math.min(files.screenshots.length, maxScreens); i++) {
        if (fs.existsSync(files.screenshots[i])) {
          await msg.reply(MessageMedia.fromFilePath(files.screenshots[i]), undefined, { caption: `*Captura de tela ${i + 1}*\nPerfil: @${username}` });
        }
      }
      if (files.screenshots.length > maxScreens) await require("./utils/logger").info(`... mais ${files.screenshots.length - maxScreens} screenshots`);
    }
  } catch (e) { log.error("Erro ao enviar arquivos Maigret:", e.message); }
}

// ==================== PHONE OSINT (Busca contas) ====================
async function manualPhoneSearch(phoneNumber) {
  // Sanitiza o número
  const cleanNumber = phoneNumber.trim().replace(/[^\d+]/g, "");
  // Tenta parsear com país padrão BR
  let phone = PhoneNumber.parsePhoneNumberFromString(cleanNumber, "BR");
  if (!phone || !phone.isValid()) {
    // Tenta sem país padrão
    phone = PhoneNumber.parsePhoneNumberFromString(cleanNumber);
  }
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
      const piResult = JSON.parse(await runPythonTool("phoneinfoga", ["scan", "-n", e164, "--json"], { timeout: 60000 }));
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
  const type = phone.getType ? phone.getType() : "DESCONHECIDO";
  return {
    valid: true, phone: e164, country: phone.country, type: typeNames[type] || type,
    carrier: "Não identificado", timezone: [],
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
  if (checkPythonTool("social_analyzer")) {
    try {
      const data = JSON.parse(await runPythonTool("social_analyzer", ["--email", email, "--json"], { timeout: 120000 }));
      if (data.profiles) for (const p of data.profiles) results.found.push({ site: `Social-Analyzer: ${p.name}`, url: p.url, note: p.metadata });
    } catch (e) { results.errors.push({ site: "Social-Analyzer", error: e.message }); }
  }
  const [localPart, domain] = email.split("@");
  return { valid: true, email, localPart, domain, searchResults: results, hasPlus: localPart.includes("+"), baseEmail: localPart.split("+")[0] + "@" + domain };
}

function formatPhoneResults(phoneInfo) {
  if (!phoneInfo.valid) return `*NÚMERO INVÁLIDO*\n\n${phoneInfo.error}`;
  const { searchResults, ...info } = phoneInfo; const { found = [], notFound = [], errors = [] } = searchResults;
  let text = `*BUSCA POR TELEFONE*

Número: ${info.formatted.international}
País: ${info.country || "Não identificado"}
Tipo: ${info.type}
Operadora: ${info.carrier}
`;
  if (found.length > 0) {
    text += `\n> *POSSÍVEIS CONTAS (${found.length})*\n\n`;
    found.slice(0, 15).forEach((r) => {
      text += `• *${r.site}*${r.note ? ` — ${r.note}` : ""}\n${r.url ? `  ${r.url}\n` : ""}`;
    });
    if (found.length > 15) text += `• E mais ${found.length - 15} resultados\n`;
  }
  if (notFound.length > 0 && found.length === 0) {
    text += `\n> *NENHUMA CONTA IDENTIFICADA*\n\nMuitos serviços não permitem confirmar contas por telefone.`;
  }
  if (errors.length > 0) text += `\n\n${errors.length} verificação(ões) não puderam ser concluídas.`;
  text += `\n\n> *LINKS RELACIONADOS*\n\n• WhatsApp: https://wa.me/${info.formatted.e164.replace("+", "")}\n• Telegram: https://t.me/${info.formatted.e164.replace("+", "")}`;
  text += `\n\n_Pesquisas desse tipo podem retornar resultados incompletos._`;
  return text;
}

function formatEmailResults(emailInfo) {
  if (!emailInfo.valid) return `*E-MAIL INVÁLIDO*\n\n${emailInfo.error}`;
  const { searchResults, ...info } = emailInfo; const { found = [], notFound = [], errors = [] } = searchResults;
  let text = `*BUSCA POR E-MAIL*

Endereço: \`${info.email}\`
Domínio: ${info.domain}
`;
  if (info.hasPlus) text += `Endereço-base: \`${info.baseEmail}\`\n`;
  if (found.length > 0) {
    text += `\n> *CONTAS OU REGISTROS IDENTIFICADOS (${found.length})*\n\n`;
    found.slice(0, 15).forEach((r) => {
      text += `• *${r.site}*${r.note ? ` — ${r.note}` : ""}\n${r.url ? `  ${r.url}\n` : ""}`;
    });
    if (found.length > 15) text += `• E mais ${found.length - 15} resultados\n`;
  }
  if (notFound.length > 0 && found.length === 0) {
    text += `\n> *NENHUM REGISTRO PÚBLICO IDENTIFICADO*\n\nIsso não garante que o endereço esteja ausente de bases privadas ou não consultadas.`;
  }
  if (errors.length > 0) text += `\n\n${errors.length} verificação(ões) não puderam ser concluídas.`;
  text += `\n\n_Os resultados são indicativos e podem estar incompletos._`;
  return text;
}

module.exports = (client, { prefix, owner, reactAndReply, isCommand, isOwner }) => {
  const hasMaigret = checkPythonTool("maigret");
  const hasSherlock = checkPythonTool("sherlock");
  log.info(
    "Recursos OSINT inicializados.",
    `Maigret=${hasMaigret ? "disponível" : "indisponível"}`,
    `Sherlock=${hasSherlock ? "disponível" : "indisponível"}`,
  );

  // /maigret
  client.on("message", async (msg) => {
    if (!isCommand(msg, "maigret")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o nome de usuário.\n\nExemplo: *${prefix}maigret swiftxzn*`);
    const username = args[0].replace("@", "");
    log.cmd(msg.from, "maigret");
    log.debug("Maigret: pesquisa iniciada.");
    await reactAndReply(msg, "🔍", `A pesquisa por *@${username}* foi iniciada com o Maigret.\n\nA análise pode levar de 2 a 3 minutos. Relatórios adicionais serão enviados quando estiverem prontos.`);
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
    } catch (e) { log.error("Erro Maigret:", e.message); return reactAndReply(msg, "❌", `Não foi possível concluir a pesquisa com o Maigret.\n\nVerifique se a ferramenta está instalada: \`pip3 install maigret\`.`); }
  });

  // /sherlock
  client.on("message", async (msg) => {
    if (!isCommand(msg, "sherlock")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o nome de usuário.\n\nExemplo: *${prefix}sherlock swiftxzn*`);
    const username = args[0].replace("@", "");
    log.cmd(msg.from, "sherlock");
    log.debug("Sherlock: pesquisa iniciada.");
    await reactAndReply(msg, "🔍", `A pesquisa por *@${username}* foi iniciada com o Sherlock.\n\nA análise pode levar de 1 a 2 minutos.`);
    try {
      let results;
      if (hasSherlock) results = await runSherlock(username);
      else { const sites = [...DEFAULT_SITES, ...loadCustomSites()]; results = await manualSearch(username, sites); }
      if (!results) throw new Error("Nenhum resultado");
      return reactAndReply(msg, "✅", formatResults(username, results, "Sherlock"));
    } catch (e) { log.error("Erro Sherlock:", e.message); return reactAndReply(msg, "❌", `Não foi possível concluir a pesquisa com o Sherlock.\n\nVerifique se a ferramenta está instalada: \`pip3 install sherlock-project\`.`); }
  });

  // /osint
  client.on("message", async (msg) => {
    if (!isCommand(msg, "osint")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe o nome de usuário.\n\nExemplo: *${prefix}osint swiftxzn*`);
    const username = args[0].replace("@", "");
    log.cmd(msg.from, "osint");
    log.debug("OSINT: pesquisa combinada iniciada.");
    await reactAndReply(msg, "🔍", `Iniciando a pesquisa de *@${username}*.\n\nOs perfis públicos disponíveis estão sendo verificados. Aguarde a conclusão.`);
    try {
      const sites = [...DEFAULT_SITES, ...loadCustomSites()];
      const results = await manualSearch(username, sites);
      return reactAndReply(msg, "✅", formatResults(username, results, "OSINT (Manual)"));
    } catch (e) { log.error("Erro OSINT:", e.message); return reactAndReply(msg, "❌", "Não foi possível concluir a pesquisa. Tente novamente mais tarde."); }
  });

  // /phone (busca contas por telefone)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "phone")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe um número com código do país e DDD.\n\nExemplo: *${prefix}phone +5511999999999*`);
    const phoneNumber = args.join(" ");
    log.cmd(msg.from, "phone");
    log.debug("Phone OSINT: consulta iniciada.", `caracteres=${phoneNumber.length}`);
    await reactAndReply(msg, "🔍", `Iniciando a verificação do número *${phoneNumber}*.\n\nOs resultados podem variar conforme as informações públicas disponíveis.`);
    try {
      const info = await manualPhoneSearch(phoneNumber);
      log.debug("Phone OSINT: consulta concluída.", `válido=${info.valid}`);
      return reactAndReply(msg, info.valid ? "✅" : "❌", formatPhoneResults(info));
    } catch (e) { log.error("Erro Phone OSINT:", e.name, e.code || "sem código"); return reactAndReply(msg, "❌", "Não foi possível concluir a verificação do número. Tente novamente mais tarde."); }
  });

  // /email (busca contas por email)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "email")) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) return reactAndReply(msg, "❌", `Informe um endereço de e-mail válido.\n\nExemplo: *${prefix}email usuario@exemplo.com*`);
    const email = args[0].toLowerCase();
    log.cmd(msg.from, "email");
    log.debug("E-mail OSINT: consulta iniciada.");
    await reactAndReply(msg, "🔍", `Iniciando a verificação de \`${email}\`.\n\nSerão consultadas apenas fontes públicas.`);
    try {
      const info = await manualEmailSearch(email);
      return reactAndReply(msg, info.valid ? "✅" : "❌", formatEmailResults(info));
    } catch (e) { log.error("Erro Email OSINT:", e.name, e.code || "sem código"); return reactAndReply(msg, "❌", "Não foi possível concluir a verificação do e-mail. Tente novamente mais tarde."); }
  });

  // /addsite (dono)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "addsite") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (args.length < 2) return reactAndReply(msg, "❌", `Informe um nome e uma URL com \`{username}\`.\n\nExemplo: *${prefix}addsite MeuSite https://site.com/user/{username}*`);
    const name = args[0], url = args[1];
    if (!url.includes("{username}")) return reactAndReply(msg, "❌", "A URL precisa conter o marcador `{username}`.");
    const customSites = loadCustomSites();
    if (customSites.find(s => s.name.toLowerCase() === name.toLowerCase())) return reactAndReply(msg, "❌", `O site *${name}* já está cadastrado.`);
    customSites.push({ name, url, check: "404", addedBy: owner.name, addedAt: new Date().toISOString() });
    saveCustomSites(customSites);
    log.config("CustomSite", `Adicionado: ${name}`);
    return reactAndReply(msg, "✅", `*Site cadastrado*\n\nNome: *${name}*\nURL: ${url}`);
  });

  // /removesite (dono)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "removesite") || !isOwner(msg)) return;
    const args = msg.body.split(" ").slice(1);
    if (!args[0]) {
      const customSites = loadCustomSites();
      if (!customSites.length) return reactAndReply(msg, "📭", "Ainda não há sites personalizados cadastrados.");
      let list = `*SITES PERSONALIZADOS (${customSites.length})*\n\n`; customSites.forEach((s, i) => { list += `${i + 1}. *${s.name}*\n   ${s.url}\n`; });
      return reactAndReply(msg, "📋", list + `\nPara remover um site, use *${prefix}removesite <número ou nome>*.`);
    }
    const customSites = loadCustomSites();
    let index = parseInt(args[0]) - 1;
    if (isNaN(index)) index = customSites.findIndex(s => s.name.toLowerCase() === args[0].toLowerCase());
    if (index < 0 || index >= customSites.length) return reactAndReply(msg, "❌", "Site não encontrado");
    const removed = customSites.splice(index, 1)[0];
    saveCustomSites(customSites);
    log.config("CustomSite", `Removido: ${removed.name}`);
    return reactAndReply(msg, "✅", `O site *${removed.name}* foi removido.`);
  });

  // /sites
  client.on("message", async (msg) => {
    if (!isCommand(msg, "sites")) return;
    const customSites = loadCustomSites();
    let text = `*SITES CONFIGURADOS*\n\n> *PADRÃO (${DEFAULT_SITES.length})*\n\n`;
    DEFAULT_SITES.slice(0, 15).forEach(s => { text += `• ${s.name}\n`; });
    if (DEFAULT_SITES.length > 15) text += `... +${DEFAULT_SITES.length - 15}\n`;
    text += `\n> *PERSONALIZADOS (${customSites.length})*\n\n`;
    if (!customSites.length) text += `Nenhum cadastrado. Use *${prefix}addsite* para incluir um.\n`;
    else customSites.forEach((s, i) => { text += `${i + 1}. *${s.name}*\n   ${s.url}\n`; });
    text += `\n> *FERRAMENTAS OPCIONAIS*\n\n• Maigret: ${hasMaigret ? "Disponível" : "Indisponível"}\n• Sherlock: ${hasSherlock ? "Disponível" : "Indisponível"}\n• PhoneInfoga: ${checkPythonTool("phoneinfoga") ? "Disponível" : "Indisponível"}\n• Social-Analyzer: ${checkPythonTool("social-analyzer") ? "Disponível" : "Indisponível"}\n\n> *COMANDOS*\n\n• *${prefix}maigret <usuário>*\n• *${prefix}sherlock <usuário>*\n• *${prefix}osint <usuário>*\n• *${prefix}phone <número>*\n• *${prefix}email <e-mail>*`;
    return reactAndReply(msg, "📋", text);
  });

  // /checkuser
  client.on("message", async (msg) => {
    if (!isCommand(msg, "checkuser")) return;
    const args = msg.body.split(" ").slice(1);
    if (args.length < 2) return reactAndReply(msg, "❌", `Informe um usuário e os nomes dos sites separados por vírgula.\n\nExemplo: *${prefix}checkuser swiftxzn github,twitter*`);
    const username = args[0].replace("@", "");
    const siteNames = args.slice(1).join(" ").split(",").map(s => s.trim().toLowerCase());
    log.cmd(msg.from, "checkuser");
    const allSites = [...DEFAULT_SITES, ...loadCustomSites()];
    const targetSites = allSites.filter(s => siteNames.includes(s.name.toLowerCase()));
    if (!targetSites.length) return reactAndReply(msg, "❌", `Não encontrei esses sites na lista.\n\nConsulte *${prefix}sites* para ver as opções.`);
    await reactAndReply(msg, "🔍", `Verificando *@${username}* em ${targetSites.length} site(s).\n\nAguarde a conclusão.`);
    const results = await manualSearch(username, targetSites);
    return reactAndReply(msg, "✅", formatResults(username, results, "CheckUser"));
  });
};
