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
 * Comandos de jogos: /jogos, /dado, /moeda, /numero, /pergunta, /rps
 */

const log = require("../utils/logger");

module.exports = (client, { prefix, reactAndReply, isCommand }) => {
  const games = {
    dado: () => `🎲 *Resultado do dado*

Você tirou: *${Math.floor(Math.random() * 6) + 1}*`,
    moeda: () => `🪙 *Cara ou coroa*

Resultado: *${Math.random() < 0.5 ? "Cara" : "Coroa"}*`,
    numero: () => `🔢 *Número sorteado*

Resultado: *${Math.floor(Math.random() * 100) + 1}*`,
    pergunta: () => {
      const respostas = [
        "Sim ✅",
        "Não ❌",
        "Talvez 🤔",
        "Com certeza! 💯",
        "Nem pense nisso 🙅",
        "Pergunte depois ⏳",
      ];
      return `🎱 *Resposta da sorte*

${respostas[Math.floor(Math.random() * respostas.length)]}`;
    },
    rps: (escolha) => {
      const opcoes = ["pedra", "papel", "tesoura"];
      const botEscolha = opcoes[Math.floor(Math.random() * 3)];
      const idx = opcoes.indexOf(escolha.toLowerCase());
      if (idx === -1) return `❌ Escolha uma opção válida: pedra, papel ou tesoura.\nExemplo: *${prefix}rps pedra*`;
      const resultado =
        idx === opcoes.indexOf(botEscolha)
          ? "Empate! 🤝"
          : idx === (opcoes.indexOf(botEscolha) + 1) % 3
          ? "Você ganhou! 🎉"
          : "Eu ganhei! 😎";
      return `✂️ *Pedra, papel e tesoura*

Sua escolha: *${escolha}*
Minha escolha: *${botEscolha}*

*${resultado}*`;
    },
  };

  // /jogos ou /jogo - menu
  client.on("message", async (msg) => {
    if (isCommand(msg, "jogos") || isCommand(msg, "jogo")) {
      log.cmd(msg.from, "jogos");

      const menu = `+================================+
|-----{ *JOGOS RÁPIDOS*
|-----{ _Escolha uma opção_
+================================+
|
|=====[ *OPÇÕES* ]=====
|
|-> *${prefix}dado* — Lançar um dado de 1 a 6
|-> *${prefix}moeda* — Sortear cara ou coroa
|-> *${prefix}numero* — Sortear um número de 1 a 100
|-> *${prefix}pergunta* — Receber uma resposta da sorte
|-> *${prefix}rps <opção>* — Pedra, papel ou tesoura
|-----{ Exemplo: *${prefix}rps pedra*
|
+================================+`;
      return reactAndReply(msg, "🎮", menu);
    }

    // Comandos individuais
    if (isCommand(msg, "dado")) {
      log.cmd(msg.from, "dado");
      return reactAndReply(msg, "🎲", games.dado());
    }
    if (isCommand(msg, "moeda")) {
      log.cmd(msg.from, "moeda");
      return reactAndReply(msg, "🪙", games.moeda());
    }
    if (isCommand(msg, "numero")) {
      log.cmd(msg.from, "numero");
      return reactAndReply(msg, "🔢", games.numero());
    }
    if (isCommand(msg, "pergunta")) {
      log.cmd(msg.from, "pergunta");
      return reactAndReply(msg, "🎱", games.pergunta());
    }

    if (isCommand(msg, "rps")) {
      log.cmd(msg.from, "rps");
      const args = msg.body.split(" ").slice(1);
      return reactAndReply(msg, "✂️", games.rps(args[0]));
    }
  });
};
