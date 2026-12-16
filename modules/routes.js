const fastify = require("fastify")
const discord = require("discord.js")
const roblox = require("./roblox.js")

const mongoose = require("mongoose")
const uniReqs = require("./mongodb/uniformrequests")
const hqExecutives = require("./mongodb/hqexecutives")

const acceptBtn = require("./buttons/acceptuniformrequest")
const completeBtn = require("./buttons/completeuniformrequest")
const rejectBtn = require("./buttons/rejectuniformrequest")

module.exports = []

module.exports.push({
    path: "/",
    method: "GET",
    /**
     * 
     * @param {fastify.FastifyRequest} request 
     * @param {fastify.FastifyReply} reply 
     */
    callback: async (request, reply) => {
        reply.send({statusCode: 200, message: "OK"})
    }
})

module.exports.push({
    path: "/uniformrequests",
    method: "POST",
    /**
     * 
     * @param {fastify.FastifyRequest} request 
     * @param {fastify.FastifyReply} reply 
     */
    callback: async (request, reply, client) => {
        const body = request.body;
        
        for (let requirement of ["robloxName", "discordName", "subcategory", "rank", "uniforms"]) {
            if (!(requirement in body)) {reply.status(400); reply.send(); return};
        }

        const {robloxName, discordName, subcategory, rank, uniforms} = body
        
        const targetChannel = await client.channels.fetch("1552012945590845520")
        const targetThread = await targetChannel.threads.fetch("1558187782743261224")
        const actionRow = new discord.ActionRowBuilder()
            .addComponents(acceptBtn.data, completeBtn.data, rejectBtn.data);
        
        const textContainer = new discord.ContainerBuilder()
            .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`### Uniform Funding Notification\nSomeone has requested uniform funding, <@&1556385054295326850>`))
            .addSeparatorComponents(new discord.SeparatorBuilder().setDivider(true))
            .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`**Username**\nRoblox: ${robloxName}\nDiscord: ${discordName}`))
            .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`**Subcategory**\nGroup: ${subcategory}\nRank: ${rank}`))
            .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`**Uniform(s)**\n${uniforms}`));

        const currentInteraction = await targetChannel.send({components: [textContainer, actionRow], flags: [discord.MessageFlags.IsComponentsV2]})

        const uniformrequest = await uniReqs.create({
            robloxName, discordName, subcategory, rank, uniforms,
            accepted: false, sentLongReminder: false,
            lastInteractionTime: Date.now(),
            currentInteraction: currentInteraction.id
        })

        await uniformrequest.save()

        reply.send({statusCode: 200, message: "OK"})
    }
})

module.exports.push({
    path: "/hyperion",
    method: "POST",
    /**
     * 
     * @param {fastify.FastifyRequest} request 
     * @param {fastify.FastifyReply} reply 
     * @param {discord.Client} client 
     */
    callback: async (request, reply, client) => {
        const body = request.body;
        
        for (let requirement of ["robloxName", "robloxId", "rank", "type"]) {
            if (!(requirement in body)) {reply.status(400); reply.send(); return};
        }

        const {robloxName, robloxId, rank} = body
        const actionType = body.type

        const targetChannel = await client.channels.fetch("1497320660626706582");
        //const targetChannel = await (await client.channels.fetch("1552012945590845520")).threads.fetch("1558187782743261224");
        
        let targetToSend = targetChannel;

        const headshot = await roblox.getThumbnailFromUserid(robloxId)
        
        const joinContainer = new discord.ContainerBuilder()
            .addSectionComponents(
                new discord.SectionBuilder()
                    .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`### Join Notification\n${rank} ${robloxName} joined HQ, <@&1497315956936937562>`))
                    .setThumbnailAccessory(
                        (thumbnail) => thumbnail.setDescription('profile picture').setURL(headshot),
                    )
            )
            .addSeparatorComponents(new discord.SeparatorBuilder().setDivider(true))
            .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`**Profile**: https://www.roblox.com/users/${robloxId}/profile\n**Game**: https://www.roblox.com/games/12856277685`))
            .setAccentColor(1096065);
        
        const leaveContainer = new discord.ContainerBuilder()
            .addSectionComponents(
                new discord.SectionBuilder()
                    .addTextDisplayComponents(new discord.TextDisplayBuilder().setContent(`### Leave Notification\n${rank} ${robloxName} left HQ`))
                    .setThumbnailAccessory(
                        (thumbnail) => thumbnail.setDescription('profile picture').setURL(headshot),
                    )
            )
            .setAccentColor(13774137);
        

        const dateNow = Date.now();
        
        let hqExecutive = await hqExecutives.findOne({robloxId});
        if (hqExecutive == null) hqExecutive = new hqExecutives({robloxId, lastInteractionTime: dateNow, messageId: ""});

        let sentMessage;
        let lastMessage = null;

        if (hqExecutive.messageId != "") {
            lastMessage = await targetToSend.messages.fetch(hqExecutive.messageId).catch(() => null);
        }

        if (actionType == "leave" && lastMessage == null ) {
            return reply.send({statusCode: 200, message: "OK"});
        } else if (actionType == "leave") {
            await lastMessage.edit({components: [leaveContainer], flags: [discord.MessageFlags.IsComponentsV2]});
            sentMessage = lastMessage;
        } else if (lastMessage == null || parseInt(dateNow) - parseInt(hqExecutive.lastInteractionTime) > 10 * 60 * 1000) {
            sentMessage = await targetToSend.send({components: [joinContainer], flags: [discord.MessageFlags.IsComponentsV2], allowedMentions: {roles: ["1497315956936937562"]}});
            if (lastMessage != null) await lastMessage.delete();
        } else {
            await lastMessage.edit({components: [joinContainer], flags: [discord.MessageFlags.IsComponentsV2]});
            sentMessage = lastMessage;
        };

        hqExecutive.lastInteractionTime = dateNow;
        hqExecutive.messageId = sentMessage.id;

        await hqExecutive.save();

        reply.send({statusCode: 200, message: "OK"})
    }
})