# MeuBot 🤖

Bot para WhatsApp feito com **whatsapp-web.js** — organizado, modular e fácil de estender.

---

## 🚀 Funcionalidades

| Categoria | Comandos |
|-----------|----------|
| **Gerais** | `/ping`, `/info` |
| **Stickers** | `/s` (img/vid), `/saudio` (vid com áudio) |
| **Jogos** | `/jogos`, `/dado`, `/moeda`, `/numero`, `/pergunta`, `/rps` |
| **Dono** | `/menu`, `/prefix`, `/nome`, `/foto`, `/setdono`, `/autoreply`, `/autoview`, `/status`, `/reiniciar`, `/limparlocks` |
| **Auto** | Respostas automáticas (oi, tchau, obrigado...), Marcar como lido |

---

## 📦 Instalação

```bash
# Clone o repositório
git clone https://github.com/Swiftxzn/WhatsBot.git
cd MeuBot

# Instale dependências
npm install

# Instale FFmpeg (para stickers com áudio)
# Windows:
winget install ffmpeg
# OU
choco install ffmpeg

# Inicie
npm run dev
```

> **Importante:** Após instalar FFmpeg, **reinicie o terminal/PC** para o PATH atualizar.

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
  "prefix": "/"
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
MeuBot/
├── config.json          # Configurações
├── main.js              # Entry point
├── package.json
├── .gitignore
├── session/             # Sessão WhatsApp (persistente)
├── node_modules/
└── commands/            # Módulos de comandos
    ├── general.js       # /ping, /info
    ├── stickers.js      # /s, /saudio
    ├── games.js         # /jogos, /dado, /moeda...
    └── owner.js         # /menu, /prefix, /nome...
```

---

## 🛠️ Adicionando Comandos

1. Crie arquivo em `commands/seu-modulo.js`
2. Exporte função: `module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, ... }) => { ... }`
3. Importe no `main.js`: `require("./commands/seu-modulo")(client, { ... })`

---

## 🔧 Comandos do Dono

| Comando | Descrição |
|---------|-----------|
| `/menu` | Menu completo do dono |
| `/prefix <novo>` | Muda prefixo (máx 3 chars) |
| `/nome <novo>` | Muda nome do bot |
| `/foto` | Muda foto de perfil (envie/responda img) |
| `/setdono <num>` | Muda número do dono |
| `/autoreply on/off` | Liga/desliga respostas auto |
| `/autoview on/off` | Marca msgs como lidas |
| `/status` | Status do bot (uptime, memória) |
| `/reiniciar` | Reinicia o bot |
| `/limparlocks` | Limpa locks do puppeteer |

---

## 📝 Licença

MIT — Use como quiser.