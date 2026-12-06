/**
 * Comandos de jogos: /jogos, /dado, /moeda, /numero, /pergunta, /rps
 */

module.exports = (client, { prefix, reactAndReply, isCommand }) => {
  const games = {
    dado: () => `🎲 *Dado*\n\nVocê tirou: ${Math.floor(Math.random() * 6) + 1}`,
    moeda: () => `🪙 *Cara ou Coroa*\n\nDeu: ${Math.random() < 0.5 ? "Cara" : "Coroa"}`,
    numero: () => `🔢 *Número Aleatório*\n\nSeu número: ${Math.floor(Math.random() * 100) + 1}`,
    pergunta: () => {
      const respostas = [
        "Sim ✅",
        "Não ❌",
        "Talvez 🤔",
        "Com certeza! 💯",
        "Nem pense nisso 🙅",
        "Pergunte depois ⏳",
      ];
      return `🎱 *8 Ball*\n\n${respostas[Math.floor(Math.random() * respostas.length)]}`;
    },
    rps: (escolha) => {
      const opcoes = ["pedra", "papel", "tesoura"];
      const botEscolha = opcoes[Math.floor(Math.random() * 3)];
      const idx = opcoes.indexOf(escolha.toLowerCase());
      if (idx === -1) return "❌ Use: pedra, papel ou tesoura";
      const resultado =
        idx === opcoes.indexOf(botEscolha)
          ? "Empate! 🤝"
          : idx === (opcoes.indexOf(botEscolha) + 1) % 3
          ? "Você ganhou! 🎉"
          : "Eu ganhei! 😎";
      return `✂️ *Pedra, Papel, Tesoura*\n\nVocê: ${escolha}\nBot: ${botEscolha}\n\n${resultado}`;
    },
  };

  // /jogos ou /jogo - menu
  client.on("message", async (msg) => {
    if (isCommand(msg, "jogos") || isCommand(msg, "jogo")) {
      const menu = `┏━━━━━━━━━━━━━━━━━━┓
┃  🎮 *JOGOS*        ┃
┗━━━━━━━━━━━━━━━━━━┛

${prefix}dado      • Joga um dado (1-6)
${prefix}moeda     • Cara ou coroa
${prefix}numero    • Número aleatório (1-100)
${prefix}pergunta  • 8 Ball (sim/não/talvez)
${prefix}rps <escolha> • Pedra/Papel/Tesoura
                   Ex: ${prefix}rps pedra`;
      return reactAndReply(msg, "🎮", menu);
    }

    // Comandos individuais
    if (isCommand(msg, "dado")) return reactAndReply(msg, "🎲", games.dado());
    if (isCommand(msg, "moeda")) return reactAndReply(msg, "🪙", games.moeda());
    if (isCommand(msg, "numero")) return reactAndReply(msg, "🔢", games.numero());
    if (isCommand(msg, "pergunta")) return reactAndReply(msg, "🎱", games.pergunta());

    if (isCommand(msg, "rps")) {
      const args = msg.body.split(" ").slice(1);
      return reactAndReply(msg, "✂️", games.rps(args[0]));
    }
  });
};