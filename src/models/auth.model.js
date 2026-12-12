const mongooese = require("mongoose");

const authSchema = new mongooese.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
        },
        password: {
            type: String,
            required: true,
        },
    },
    { timestamps: true }
);      

module.exports = mongooese.model("Auth", authSchema);