
const mongoose = require("mongoose");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");

const { getGridFS } = require("../config/gridfs");
const Project = require("../models/Project");

const checkProjectAccess = async (projectId, user) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return null;
    }

    const project = await Project.findById(projectId);

    if (!project) return null;

    const isOwner = project.owner.toString() === user._id.toString();

    const isMember = project.members.some(
        member => member.user.toString() === user._id.toString()
    );

    if (!isOwner && !isMember && user.role !== "admin") {
        return null;
    }

    return project;
};

// Upload dataset
const uploadDataset = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a dataset"
            });
        }

        const project = await checkProjectAccess(
            req.params.projectId,
            req.user
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied"
            });
        }

        const bucket = getGridFS();

        const uploadStream = bucket.openUploadStream(
            req.file.originalname,
            {
                contentType: req.file.mimetype,
                metadata: {
                    projectId: project._id,
                    uploadedBy: req.user._id,
                    description: req.body.description || "",
                    fileType: "dataset"
                }
            }
        );

        await pipeline(
            Readable.from(req.file.buffer),
            uploadStream
        );

        res.status(201).json({
            success: true,
            message: "Dataset uploaded successfully",
            dataset: {
                id: uploadStream.id,
                name: uploadStream.filename,
                size: req.file.size
            }
        });

    } catch (error) {
        next(error);
    }
};

// Get project datasets
const getDatasets = async (req, res, next) => {
    try {
        const project = await checkProjectAccess(
            req.params.projectId,
            req.user
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied"
            });
        }

        const bucket = getGridFS();

        const files = await bucket.find({
            "metadata.projectId": project._id,
            "metadata.fileType": "dataset"
        }).toArray();

        res.json({
            success: true,
            datasets: files.map(file => ({
                id: file._id,
                name: file.filename,
                size: file.length,
                contentType: file.contentType,
                description: file.metadata.description,
                uploadedBy: file.metadata.uploadedBy,
                uploadedAt: file.uploadDate
            }))
        });

    } catch (error) {
        next(error);
    }
};

// Download dataset
const downloadDataset = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.datasetId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dataset ID"
            });
        }

        const bucket = getGridFS();
        const datasetId = new mongoose.Types.ObjectId(req.params.datasetId);

        const file = await bucket.find({
            _id: datasetId,
            "metadata.fileType": "dataset"
        }).next();

        if (!file) {
            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });
        }

        const project = await checkProjectAccess(
            file.metadata.projectId.toString(),
            req.user
        );

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        res.set("Content-Type", file.contentType || "application/octet-stream");
        res.set(
            "Content-Disposition",
            `attachment; filename*=UTF-8''${encodeURIComponent(file.filename)}`
        );

        bucket.openDownloadStream(datasetId)
            .on("error", next)
            .pipe(res);

    } catch (error) {
        next(error);
    }
};

// Delete dataset
const deleteDataset = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.datasetId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dataset ID"
            });
        }

        const bucket = getGridFS();
        const datasetId = new mongoose.Types.ObjectId(req.params.datasetId);

        const file = await bucket.find({
            _id: datasetId,
            "metadata.fileType": "dataset"
        }).next();

        if (!file) {
            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });
        }

        const project = await checkProjectAccess(
            file.metadata.projectId.toString(),
            req.user
        );

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const isUploader =
            file.metadata.uploadedBy.toString() === req.user._id.toString();

        const isOwner =
            project.owner.toString() === req.user._id.toString();

        if (!isUploader && !isOwner && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this dataset"
            });
        }

        await bucket.delete(datasetId);

        res.json({
            success: true,
            message: "Dataset deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadDataset,
    getDatasets,
    downloadDataset,
    deleteDataset
};
