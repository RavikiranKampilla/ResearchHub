const mongoose = require("mongoose");
const { GridFSBucket } = require("mongodb");

let gridfsBucket;

const initializeGridFS = () => {
    const db = mongoose.connection.db;

    if (!db) {
        throw new Error("MongoDB connection is not ready");
    }

    gridfsBucket = new GridFSBucket(db, {
        bucketName: "researchFiles"
    });

    console.log("MongoDB GridFS initialized");
};

const getGridFS = () => {
    if (!gridfsBucket) {
        throw new Error("GridFS is not initialized");
    }

    return gridfsBucket;
};

module.exports = { initializeGridFS, getGridFS };