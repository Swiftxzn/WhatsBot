# WhatsBot 🤖

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-18%2B-green?logo=node.js)
![License](https://img.shields.io/badge/License-AGPLv3-blue)
![WhatsApp Web.js](https://img.shields.io/badge/whatsapp--web.js-2.2412.54-green)
![Status](https://img.shields.io/badge/Status-Active-brightgreen)

**Bot para WhatsApp completo, modular e extensível — construído com whatsapp-web.js**

[🚀 Início Rápido](#-in%C3%ADcio-r%C3%A1pido) • [⚙️ Configuração](#%EF%B8%8F-configura%C3%A7%C3%A3o) • [🤖 IA & Busca Web](#-ia--busca-web) • [📋 Comandos](#-comandos) • [🏗️ Arquitetura](#%EF%B8%8F-arquitetura)

</div>

---

## 🚀 Início Rápido

### 🖥️ Windows / Linux / macOS

```bash
# 1. Clone o repositório
git clone https://github.com/Swiftxzn/WhatsBot.git
cd WhatsBot

# 2. Instale dependências
npm install

# 3. Instale FFmpeg (necessário para /saudio - stickers com áudio)
# Windows:
winget install ffmpeg
# OU
choco install ffmpeg

# Linux (Ubuntu/Debian):
sudo apt update && sudo apt install ffmpeg

# macOS:
brew install ffmpeg

# 4. Configure
cp config_exemple.json config.json
# Edite config.json com seus números

# 5. Inicie
npm run dev      # Desenvolvimento (hot reload)
npm start        # Produção
```

> **⚠️ Importante:** Após instalar FFmpeg, **reinicie o terminal/PC** para o PATH atualizar.

### 📱 Termux (Android)

```bash
# Instalação rápida
pkg update && pkg upgrade -y && pkg install nodejs git ffmpeg python build-essential termux-api -y && git clone https://github.com/Swiftxzn/WhatsBot.git && cd WhatsBot && npm install && termux-wake-lock && npm run dev
```

**Configurações recomendadas Android 12+:**
- Configurações → Apps → Termux → Bateria → **Irrestrito**
- Desative "Otimização de bateria" para o Termux
- Execute `termux-setup-storage` para acesso à pasta `session/`

---

## ⚙️ Configuração

Edite `config.json`:

```json
{
  "bot": {
    "name": "MeuBot",
    "number": "5511999999999@c.us",
    "lid": "9999999999999999@lid"
  },
  "owner": {
    "name": "SeuNome",
    "number": "5511999999999@c.us",
    "lid": "123456789012345@lid"
  },
  "prefix": "/",
  "ai": {
    "enabled": true,
    "provider": "ollama",
    "ollamaHost": "http://localhost:11434",
    "model": "gemma3:4b",
    "systemPrompt": "Você é um assistente virtual amigável...",
    "maxTokens": 500,
    "temperature": 0.7,
    "ignoreCommands": true,
    "onlyPrivate": true
  },
  "state": {
    "autoRepliesEnabled": false,
    "autoViewEnabled": false,
    "autoCallReplyEnabled": false,
    "autoAudioReplyEnabled": false
  },
  "customPrompts": {
    "5511999999999": "Prompt personalizado para este número..."
  }
}
```

| Campo | Descrição |
|-------|-----------|
| `bot.name` | Nome do bot (aparece em stickers e menus) |
| `bot.number` | Número do bot no formato `@c.us` |
| `bot.lid` | LID do bot (WhatsApp Business usa `@lid`) |
| `owner.number` | Número do dono (`@c.us`) — **apenas ele usa comandos admin** |
| `owner.lid` | LID do dono — **obrigatório para reconhecer o dono** |
| `prefix` | Prefixo dos comandos (`/`, `!`, `.`) |
| `ai.provider` | `openai`, `anthropic`, `gemini`, `ollama` |
| `ai.apiKey` | Chave da API (não precisa para Ollama) |
| `ai.ollamaHost` | Endereço do Ollama (padrão: `http://localhost:11434`) |
| `ai.ignoreCommands` | Ignora mensagens que começam com prefixo |
| `ai.onlyPrivate` | Só responde em conversas privadas (1:1) |

> **Como pegar seu LID:** Envie `/meuoid` no WhatsApp após logar. Copie o `msg.from` (ex: `111652372496434@lid`).

---

## 🤖 IA & Busca Web

### Provedores Suportados

| Provedor | Comando | Gratuito? | Key? | Ideal para |
|----------|---------|-----------|------|------------|
| **Ollama (Local)** | `/ia provider ollama` | ✅ 100% grátis, ilimitado | ❌ | Privacidade, custo zero |
| **Google Gemini** | `/ia provider gemini` | ✅ 15 req/min, 1M tokens/mês | Sim (grátis) | Uso geral, código |
| **OpenAI** | `/ia provider openai` | ❌ Precisa créditos | Sim | GPT-4o, qualidade máxima |
| **Anthropic** | `/ia provider anthropic` | ❌ Precisa créditos | Sim | Raciocínio complexo |

### Recursos Avançados da IA

#### 🔍 **Busca Web Automática**
A IA detecta automaticamente quando precisa de informação atual e busca no DuckDuckGo:
- Notícias recentes
- Preços, cotações, clima
- Resultados de jogos, eleições
- Qualquer coisa com "hoje", "agora", "atual", "2024", "2025", "2026"

#### 📅 **Data/Hora Injetada**
Todo prompt recebe automaticamente: `[DATA/HORA ATUAL: Sexta-feira, 12 de Dezembro de 2026 às 21:30]`

#### 👤 **Prompts Personalizados por Número**
Configure prompts diferentes para contatos específicos:

```json
"customPrompts": {
  "5511999999999": "Você é um atendente formal. Use 'senhor/a'. Responda com passos numerados.",
  "5511888888888": "Você é um amigo próximo, use gírias e memes. Seja descontraído.",
  "5511777777777": "Modo técnico: respostas diretas, sem formalidades, foque em código/soluções."
}
```

**Comandos de gerenciamento (só dono):**
| Comando | Descrição |
|---------|-----------|
| `/ia prompt-custom <número> <prompt>` | Define prompt personalizado |
| `/ia prompt-custom-list` | Lista todos os prompts |
| `/ia prompt-custom-del <número>` | Remove prompt personalizado |

---

## 📋 Comandos

### 🎮 Gerais
| Comando | Descrição |
|---------|-----------|
| `/ping` | Testa latência |
| `/info` | Info do bot |
| `/menu` | Menu principal |
| `/bot` | Status do bot |
| `/meuoid` | Mostra seu ID (debug) |

### 🎨 Stickers
| Comando | Descrição |
|---------|-----------|
| `/s` | Cria sticker de imagem/vídeo (responda mídia) |
| `/saudio` | Cria sticker de vídeo **com áudio** (responda vídeo) |

### 🎲 Jogos
| Comando | Descrição |
|---------|-----------|
| `/jogos` | Lista jogos disponíveis |
| `/dado [faces]` | Rola dado (padrão 6 faces) |
| `/moeda` | Cara ou coroa |
| `/numero <min> <max>` | Número aleatório |
| `/pergunta` | Pergunta aleatória |
| `/rps` | Pedra, papel, tesoura |

### ⚡ Auto-Respostas (só dono)
| Comando | Descrição |
|---------|-----------|
| `/autoreply on/off` | Liga/desliga respostas automáticas (oi, tchau, obrigado...) |
| `/autoview on/off` | Marca mensagens como lidas automaticamente |
| `/autocall on/off` | Responde ligações automaticamente |
| `/autoaudio on/off` | Responde áudios/voice automaticamente |

### 🤖 IA (só dono)
| Comando | Descrição |
|---------|-----------|
| `/ia` | Menu de configuração da IA |
| `/ia on/off` | Ativa/desativa IA |
| `/ia provider <nome>` | Muda provedor (`ollama`, `gemini`, `openai`, `anthropic`) |
| `/ia model <modelo>` | Define modelo |
| `/ia key <chave>` | Salva API key |
| `/ia prompt <texto>` | Prompt padrão (systemPrompt) |
| `/ia prompt-custom <num> <txt>` | Prompt para número específico |
| `/ia prompt-custom-list` | Lista prompts personalizados |
| `/ia prompt-custom-del <num>` | Remove prompt personalizado |
| `/ia temp <0-2>` | Temperatura (criatividade) |
| `/ia tokens <n>` | Limite de tokens |
| `/ia ignore on/off` | Ignorar comandos |
| `/ia private on/off` | Só privado |
| `/ia ollama-host <url>` | Endereço Ollama |
| `/ia status` | Status da IA |

### 👑 Admin (só dono)
| Comando | Descrição |
|---------|-----------|
| `/menu` | Menu admin completo |
| `/dono` | Info do dono + comandos admin |
| `/prefix <novo>` | Muda prefixo (máx 3 chars) |
| `/nome <novo>` | Muda nome do bot |
| `/foto` | Muda foto de perfil (responda imagem) |
| `/setdono <número>` | Muda número do dono |
| `/status` | Status completo (uptime, memória, IA, sessão) |
| `/reiniciar` | Reinicia o bot |
| `/limparlocks` | Limpa locks do Puppeteer |

---

## 🏗️ Arquitetura

```
WhatsBot/
├── config.json          # Configurações (no .gitignore)
├── config_exemple.json  # Exemplo de config
├── main.js              # Entry point
├── package.json
├── .gitignore
├── session/             # Sessão WhatsApp (persistente, no .gitignore)
├── node_modules/
├── utils/
│   ├── logger.js        # Logger colorido com símbolos
│   ├── whatsappMenu.js  # Menus responsivos com formatação do WhatsApp
│   └── ...
└── commands/            # Módulos de comandos (injeção de dependência)
    ├── general.js       # /ping, /info, /menu, /bot, /meuoid
    ├── stickers.js      # /s, /saudio (FFmpeg)
    ├── games.js         # Jogos diversos
    ├── autoReplies.js   # Auto-reply, auto-view, auto-call, auto-audio
    ├── ai.js            # IA (Ollama, Gemini, OpenAI, Anthropic) + Busca Web
    └── owner.js         # Comandos admin + config IA
```

### Padrões de Design
- **Injeção de dependência** — módulos recebem apenas o que precisam
- **Handlers isolados** — cada comando é um `client.on("message")` independente
- **Logger estruturado** — símbolos, cores, formatação de números (`•••5708@lid`)
- **Sessão persistente** — pasta `session/` fixa, sobrevive a reinícios
- **Config-driven** — features ligadas/desligadas via `config.json`

---

## 🎨 Logger Colorido

Terminal com saída estruturada e símbolos:

```
╔══════════════════════════════════════╗
║  Dutzz   v1.0.1                    ║
║  Prefixo: /                          ║
╚══════════════════════════════════════╝

[21:37:11] ⚙ CONFIG   │ IA Client = Ollama conectado (http://localhost:11434)
[21:37:14] ℹ INFO     │ Recursos OSINT inicializados. Maigret=disponível
[21:37:14] ℹ INFO     │ Módulos e eventos registrados.
[21:37:14] ▶ START    │ Inicializando a conexão com o WhatsApp.
[21:37:28] █ QR       │ QR Code gerado. Escaneie com o WhatsApp.

[21:45:12] ✉ MSG      │ •••5708@lid → Oi, tudo bem?
[21:45:12] 🤖 AI      │ Ollama/gemma3:4b → Resposta gerada (busca web: 3 resultados)
[21:45:15] ⌘ CMD      │ •••5708@lid → /menu
[21:45:18] ⚙ CONFIG   │ Prefixo alterado: / → !
[21:45:20] 🔒 LOCK    │ Limpando locks do Puppeteer
[21:45:22] ⟳ RESTART  │ Reiniciando bot solicitado pelo dono
```

**Níveis de log:**
| Símbolo | Nível | Uso |
|---------|-------|-------|
| `⚙` | CONFIG | Configurações, conexões |
| `ℹ` | INFO | Informações gerais |
| `✓` | OK | Sucesso |
| `⚠` | WARN | Avisos |
| `✗` | ERROR | Erros |
| `▶` | START | Inicialização |
| `█` | QR | QR Code |
| `✉` | MSG | Mensagem recebida |
| `⌘` | CMD | Comando executado |
| `🤖` | AI | IA processando |
| `🎨` | STICKER | Sticker criado |
| `🎮` | GAME | Jogo |
| `🔒` | LOCK | Limpeza de locks |
| `⟳` | RESTART | Reinicialização |

---

## 🔒 Segurança

- `config.json` no `.gitignore` — **API keys nunca no git**
- `session/` no `.gitignore` — sessão WhatsApp privada
- `.wwebjs_auth/`, `.wwebjs_cache/` ignorados
- `node_modules/` ignorado
- `logs/`, `data/` ignorados
- Prompts personalizados ficam no `config.json` (local)

---

## 🐛 Troubleshooting

| Problema | Solução |
|----------|---------|
| `Error: The browser is already running` | `taskkill /F /IM chrome.exe` + delete `session/Singleton*` |
| QR code não aparece / expira rápido | Feche Chrome, delete `session/`, reinicie |
| IA não responde | Verifique `/ia status`, Ollama rodando (`ollama serve`) |
| Sticker com áudio falha | Instale FFmpeg e reinicie terminal |
| Bot não reconhece dono | Confira `owner.lid` no config.json (`/meuoid` pra ver) |
| `EMFILE: too many open files` | `ulimit -n 10000` (Linux/Termux) |
| Sessão não persiste | Use pasta `session/` fixa (já configurado) |

---

## 📝 Licença

**GNU AGPLv3** — Licença livre e copyleft forte.

| Permitido | Não Permitido |
|-----------|---------------|
| ✅ Uso comercial | ❌ Sublicenciar sob outra licença |
| ✅ Modificação | ❌ Remover avisos de licença |
| ✅ Distribuição | |
| ✅ Uso privado | |

> **Diferença chave AGPLv3 vs GPLv3:** Se você rodar o software modificado em um servidor acessível pela rede (como um bot WhatsApp), deve oferecer o código fonte aos usuários que interagem com ele.

Veja [`LICENSE`](LICENSE) para o texto completo.

---

## 🤝 Contribuindo

1. Fork o projeto
2. Crie branch: `git checkout -b feature/nova-funcionalidade`
3. Commit: `git commit -m 'feat: adiciona nova funcionalidade'`
4. Push: `git push origin feature/nova-funcionalidade`
5. Abra Pull Request

---

## 👨‍💻 Autor

**Swiftxzn** — [GitHub](https://github.com/Swiftxzn) • [WhatsBot Repo](https://github.com/Swiftxzn/WhatsBot)

---

<div align="center">

⭐ **Se este projeto te ajudou, deixe uma estrela!** ⭐

</div>
