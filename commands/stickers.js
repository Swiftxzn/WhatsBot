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
 * Comandos de stickers: /s, /saudio
 */

const log = require("../utils/logger");

module.exports = (client, { prefix, bot, owner, reactAndReply, isCommand, getMediaFromMsg }) => {
  // /s - sticker normal
  client.on("message", async (msg) => {
    if (!isCommand(msg, "s")) return;

    log.cmd(msg.from, "s");

    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", `Para criar um sticker, envie uma imagem ou um vídeo junto com *${prefix}s*.\n\nTambém é possível responder diretamente a uma mídia com o comando.`);

    try {
      const media = await targetMsg.downloadMedia();
      log.debug("Sticker: mídia recebida.", `tipo=${media.mimetype || "desconhecido"}`);
      await client.sendMessage(msg.from, media, {
        sendMediaAsSticker: true,
        stickerAuthor: bot.name,
        stickerName: owner.name,
      });
      await msg.react("✅");
      log.sticker("Sticker criado com sucesso.");
    } catch (e) {
      log.error("Falha ao criar sticker:", e.message);
      await reactAndReply(msg, "❌", "Não foi possível criar o sticker. Tente novamente.");
    }
  });

  // /saudio - sticker com áudio (apenas vídeo)
  client.on("message", async (msg) => {
    if (!isCommand(msg, "saudio")) return;

    log.cmd(msg.from, "saudio");

    const targetMsg = await getMediaFromMsg(msg);
    if (!targetMsg) return reactAndReply(msg, "❌", `Para criar um sticker com áudio, envie ou responda a um vídeo com *${prefix}saudio*.`);

    try {
      const media = await targetMsg.downloadMedia();
      log.debug("Sticker com áudio: mídia recebida.", `tipo=${media.mimetype || "desconhecido"}`);
      if (!media?.mimetype?.startsWith("video/")) {
        return reactAndReply(msg, "❌", "Este comando aceita apenas vídeos para manter o áudio.");
      }

      await client.sendMessage(msg.from, media, {
        sendMediaAsSticker: true,
        stickerAuthor: bot.name,
        stickerName: owner.name,
      });
      await msg.react("✅");
      log.sticker("Sticker com áudio criado com sucesso.");
    } catch (e) {
      log.error("Falha ao criar sticker com áudio:", e.message);
      if (e.code === "ENOENT" || e.message?.includes("ffmpeg")) {
        await reactAndReply(
          msg,
          "⚠️",
          "O FFmpeg não foi encontrado ou está indisponível.\n\nInstale-o pelo terminal com uma destas opções:\n\n• winget install ffmpeg\n• choco install ffmpeg\n\nDepois, reinicie o bot."
        );
      } else {
        await reactAndReply(msg, "❌", "Não foi possível criar o sticker com áudio. Tente novamente.");
      }
    }
  });
};
