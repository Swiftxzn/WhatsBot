# WhatsBot 🤖

Bot para WhatsApp feito com **whatsapp-web.js** — organizado, modular, colorido e fácil de estender.

**Repositório:** https://github.com/Swiftxzn/WhatsBot

---

## 🚀 Funcionalidades

| Categoria | Comandos |
|-----------|----------|
| **Gerais** | `/ping`, `/info`, `/menu`, `/bot` |
| **Stickers** | `/s` (img/vid), `/saudio` (vid com áudio) |
| **Jogos** | `/jogos`, `/dado`, `/moeda`, `/numero`, `/pergunta`, `/rps` |
| **IA Conversacional** | `/ia` (Gemini, OpenAI, Anthropic, Ollama) |
| **Auto-Respostas** | Palavras-chave (oi, tchau, obrigado...), `/autoreply on/off` |
| **Auto-View** | `/autoview on/off` (marca msgs como lidas) |
| **Auto-Call** | `/autocall on/off` (responde ligações) |
| **Auto-Audio** | `/autoaudio on/off` (responde áudios/voice) |
| **Dono/Admin** | `/menu`, `/dono`, `/prefix`, `/nome`, `/foto`, `/setdono`, `/autoreply`, `/autoview`, `/autocall`, `/autoaudio`, `/ia`, `/status`, `/reiniciar`, `/limparlocks` |

---

## 📦 Instalação

### 🖥️ Windows / Linux / macOS

```bash
# Clone o repositório
git clone https://github.com/Swiftxzn/WhatsBot.git
cd WhatsBot

# Instale dependências
npm install

# Instale FFmpeg (para stickers com áudio /saudio)
# Windows:
winget install ffmpeg
# OU
choco install ffmpeg

# Linux (Ubuntu/Debian):
sudo apt update && sudo apt install ffmpeg

# macOS:
brew install ffmpeg

# Inicie (desenvolvimento com hot reload)
npm run dev

# Produção
npm start
```

> **Importante:** Após instalar FFmpeg, **reinicie o terminal/PC** para o PATH atualizar.

---

### 📱 Termux (Android)

```bash
# Atualize pacotes
pkg update && pkg upgrade -y

# Instale Node.js, Git, FFmpeg e Python (necessário para alguns módulos)
pkg install nodejs git ffmpeg python -y

# Clone o repositório
git clone https://github.com/Swiftxzn/WhatsBot.git
cd WhatsBot

# Instale dependências (pode demorar um pouco no Termux)
npm install

# Se der erro de permissão ou módulos nativos:
pkg install build-essential -y
npm rebuild

# Inicie
npm run dev
```

> **Dicas Termux:**
> - Mantenha o Termux aberto (não minimize) enquanto o bot roda
> - Use `termux-wake-lock` para evitar que o Android hiberne o app:
>   ```bash
>   pkg install termux-api -y
>   termux-wake-lock
>   ```
> - Para rodar em background: `npm run dev &` ou use `nohup npm run dev &`

---

## ⚙️ Configuração

Edite `config.json`:

```json
{
  "bot": {
    "name": "MeuBot",
    "number": "5511999999999@c.us"
  },
  "owner": {
    "name": "SeuNome",
    "number": "5511999999999@c.us",
    "lid": "123456789012345@lid"
  },
  "prefix": "/",
  "ai": {
    "enabled": false,
    "provider": "gemini",
    "apiKey": "",
    "model": "gemini-1.5-flash",
    "systemPrompt": "Você é um assistente virtual amigável e útil...",
    "maxTokens": 500,
    "temperature": 0.7,
    "ignoreCommands": true,
    "onlyPrivate": false
  }
}
```

| Campo | Descrição |
|-------|-----------|
| `bot.name` | Nome do bot (aparece no sticker e menus) |
| `bot.number` | Número do bot (formato `@c.us`) |
| `owner.name` | Nome do dono |
| `owner.number` | Número do dono (`@c.us`) |
| `owner.lid` | **LID** do dono (WhatsApp usa `@lid` para privacidade) |
| `prefix` | Prefixo dos comandos (ex: `/`, `!`, `.`) |
| `ai.enabled` | Ativa/desativa IA |
| `ai.provider` | `openai`, `anthropic`, `gemini`, `ollama` |
| `ai.apiKey` | Chave da API (não precisa para Ollama) |
| `ai.model` | Modelo a usar |
| `ai.ignoreCommands` | Ignora mensagens que começam com prefixo |
| `ai.onlyPrivate` | Só responde em conversas privadas |

> **Como pegar seu LID:** Envie `/meuoid` no WhatsApp após logar. Copie o `msg.from` (ex: `111652372496434@lid`).

---

## 🏃 Scripts

```bash
npm run dev    # Desenvolvimento (hot reload com nodemon)
npm start      # Produção
```

---

## 📁 Estrutura

```
WhatsBot/
├── config.json          # Configurações
├── main.js              # Entry point
├── package.json
├── .gitignore
├── session/             # Sessão WhatsApp (persistente)
├── node_modules/
├── utils/
│   └── logger.js        # Logger colorido
└── commands/            # Módulos de comandos
    ├── general.js       # /ping, /info, /menu, /bot
    ├── stickers.js      # /s, /saudio
    ├── games.js         # /jogos, /dado, /moeda...
    ├── autoReplies.js   # Auto-reply, auto-view, auto-call, auto-audio
    ├── ai.js            # IA (Gemini, OpenAI, Anthropic, Ollama)
    └── owner.js         # /menu, /prefix, /nome, /ia...
```

---

## 🤖 IA Conversacional

Suporta **4 provedores**:

| Provedor | Comando | Gratuito? | Key? |
|----------|---------|-----------|------|
| **Google Gemini** | `/ia provider gemini` | ✅ 15 req/min, 1M tokens/mês | Sim (grátis) |
| **OpenAI** | `/ia provider openai` | ❌ Precisa créditos | Sim |
| **Anthropic** | `/ia provider anthropic` | ❌ Precisa créditos | Sim |
| **Ollama (Local)** | `/ia provider ollama` | ✅ 100% grátis, ilimitado | ❌ Não |

### Configuração rápida:

```bash
# Google Gemini (recomendado - free tier generoso)
/ia provider gemini
/ia key SUA_KEY_AQUI
/ia model gemini-1.5-flash
/ia on

# Ollama (100% local, zero custo)
# 1. Instale: https://ollama.com/download
# 2. Baixe modelo: ollama pull llama3.1:8b
/ia provider ollama
/ia model llama3.1:8b
/ia ollama-host http://localhost:11434
/ia on
```

---

## 🛠️ Adicionando Comandos

1. Crie arquivo em `commands/seu-modulo.js`
2. Exporte função:
   ```js
   module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, log, ... }) => { ... }
   ```
3. Importe no `main.js`:
   ```js
   require("./commands/seu-modulo")(client, { prefix, bot, owner, reactAndReply, isCommand, log, ... })
   ```

---

## 🔧 Comandos do Dono (Admin)

| Comando | Descrição |
|---------|-----------|
| `/menu` | Menu admin completo |
| `/dono` | Info do dono + comandos admin (público) |
| `/prefix <novo>` | Muda prefixo (máx 3 chars) |
| `/nome <novo>` | Muda nome do bot |
| `/foto` | Muda foto de perfil (envie/responda img) |
| `/setdono <num>` | Muda número do dono |
| `/autoreply on/off` | Liga/desliga auto-reply |
| `/autoview on/off` | Liga/desliga auto-view (marca lido) |
| `/autocall on/off` | Liga/desliga auto-call (ligações) |
| `/autoaudio on/off` | Liga/desliga auto-audio (voice) |
| `/ia` | Configuração completa da IA |
| `/status` | Status do bot (uptime, memória, IA) |
| `/reiniciar` | Reinicia o bot |
| `/limparlocks` | Limpa locks do Puppeteer |

---

## 🎨 Logger Colorido

O terminal exibe logs bonitos com cores e símbolos:

```
╔══════════════════════════════════════╗
║  Dutzz   v1.0.0                    ║
║  Prefixo: /                          ║
╚══════════════════════════════════════╝

[21:53:27] ⚙ IA Client → Google Gemini conectado
[21:53:31] ▶ START Dutzz  está pronto!
[21:53:31] ⚙ Prefixo → /
[21:53:31] ⚙ Provedor IA → gemini

[21:54:12] ✉ 5512996695708@c.us → Oi tudo bem?
[21:54:12] 🤖 IA gemini/gemini-1.5-flash → Respondeu 5512996695708@c.us
[21:54:15] ⌘ 5512996695708@c.us → /menu
[21:54:18] ⚙ Config → Prefixo / → !
[21:54:20] 🔒 LOCK → Limpando locks do Puppeteer
[21:54:22] ⟳ RESTART Reiniciando bot solicitado pelo dono
```

---

## 🔒 Segurança

- `config.json` no `.gitignore` (API keys protegidas)
- `session/` no `.gitignore` (sessão WhatsApp)
- `.wwebjs_auth/`, `.wwebjs_cache/` ignorados
- `node_modules/` ignorado

---

## 📝 Licença

MIT — Use como quiser.

---

**Desenvolvido por [Swiftxzn](https://github.com/Swiftxzn)** ⭐