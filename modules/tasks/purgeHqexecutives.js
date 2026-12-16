const discord = require("discord.js")
const mongoose = require("mongoose")
const hqExecutives = require("./../mongodb/hqexecutives")

module.exports = {
    enabled: true,

    /**
     * 
     * @param {discord.Client} client 
     */
    async execute(client) {
        const hq_executives = await hqExecutives.find({});
        const dateNow = Date.now();
        for (let hqExecutive of hq_executives) {
            const lastInteractionTime = parseInt(hqExecutive.lastInteractionTime);

            if (dateNow - lastInteractionTime > 4 * 60 * 60 * 1000) {
                await hqExecutive.deleteOne();
                const targetChannel = await client.channels.fetch("1497320660626706582");
                //const targetChannel = await (await client.channels.fetch("1552012945590845520")).threads.fetch("1558187782743261224");
                const lastMessage = await targetChannel.messages.fetch(hqExecutive.messageId).catch(() => null);

                if (lastMessage != null) {
                    await lastMessage.delete();
                }
            }
        }
    }
}