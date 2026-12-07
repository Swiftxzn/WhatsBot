/**
 * Comandos de stickers: /s, /saudio
 */

const log = require("../utils/logger");

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, getMediaFromMsg }) => {
  // /s - sticker normal
  client.on("message", async (msg) => {
    if (!isCommand(msg, "s")) return;

    log.cmd(msg.from, "s");

    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", "Para criar um sticker, envie ou responda a uma imagem ou vídeo com */s*.");

    try {
      const media = await targetMsg.downloadMedia();
      await client.sendMessage(msg.from, media, {
        sendMediaAsSticker: true,
        stickerAuthor: bot.name,
        stickerName: owner.name,
      });
      await msg.react("✅");
      log.sticker(`Sticker criado por ${msg.from}`);
    } catch (e) {
      log.error("Erro sticker:", e.message);
      await reactAndReply(msg, "❌", "Não foi possível criar o sticker. Tente novamente.");
    }
  });

  // /saudio - sticker com áudio (apenas vídeo)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "saudio")) return;

    log.cmd(msg.from, "saudio");

    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", "Para criar um sticker com áudio, envie ou responda a um vídeo com */saudio*.");

    try {
      const media = await targetMsg.downloadMedia();
      if (!media.mimetype.startsWith("video/")) {
        return reactAndReply(msg, "❌", "Este comando aceita apenas vídeos para preservar o áudio.");
      }

      await client.sendMessage(msg.from, media, {
        sendMediaAsSticker: true,
        stickerAuthor: bot.name,
        stickerName: owner.name,
      });
      await msg.react("✅");
      log.sticker(`Sticker c/ áudio criado por ${msg.from}`);
    } catch (e) {
      log.error("Erro sticker áudio:", e.message);
      if (e.code === "ENOENT" || e.message?.includes("ffmpeg")) {
        await reactAndReply(
          msg,
          "⚠️",
          "O FFmpeg não foi encontrado ou está indisponível.\n\nPara instalar, execute no terminal:\n• winget install ffmpeg\nou\n• choco install ffmpeg\n\nDepois, reinicie o bot."
        );
      } else {
        await reactAndReply(msg, "❌", "Não foi possível criar o sticker com áudio. Tente novamente.");
      }
    }
  });
};
