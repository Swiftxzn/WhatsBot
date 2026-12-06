/**
 * Comandos de stickers: /s, /saudio
 */

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, getMediaFromMsg }) => {
  // /s - sticker normal
  client.on("message", async (msg) => {
    if (!isCommand(msg, "s")) return;

    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", "Envie/responda uma imagem ou vídeo com /s");

    try {
      const media = await targetMsg.downloadMedia();
      await client.sendMessage(msg.from, media, {
        sendMediaAsSticker: true,
        stickerAuthor: bot.name,
        stickerName: owner.name,
      });
      await msg.react("✅");
    } catch (e) {
      console.error("Erro sticker:", e);
      await reactAndReply(msg, "❌", "Erro ao criar sticker");
    }
  });

  // /saudio - sticker com áudio (apenas vídeo)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "saudio")) return;

    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", "Envie/responda um vídeo com /saudio");

    try {
      const media = await targetMsg.downloadMedia();
      if (!media.mimetype.startsWith("video/")) {
        return reactAndReply(msg, "❌", "Apenas vídeos funcionam com áudio");
      }

      await client.sendMessage(msg.from, media, {
        sendMediaAsSticker: true,
        stickerAuthor: bot.name,
        stickerName: owner.name,
      });
      await msg.react("✅");
    } catch (e) {
      console.error("Erro sticker áudio:", e);
      if (e.code === "ENOENT" || e.message?.includes("ffmpeg")) {
        await reactAndReply(
          msg,
          "⚠️",
          "FFmpeg não instalado!\n\nInstale: `winget install ffmpeg`\nOu: `choco install ffmpeg`\nDepois reinicie o terminal."
        );
      } else {
        await reactAndReply(msg, "❌", "Erro ao criar sticker com áudio");
      }
    }
  });
};