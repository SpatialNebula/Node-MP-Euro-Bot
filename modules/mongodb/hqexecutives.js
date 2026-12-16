const mongoose = require("mongoose")

const hqExecutiveSchema = mongoose.Schema({
    robloxId: String,
    lastInteractionTime: String,
    messageId: String
})

const hqExecutives = mongoose.model("hqexecutives", hqExecutiveSchema)

module.exports = hqExecutives