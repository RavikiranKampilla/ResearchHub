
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

// Get the logical document ID and its versions
const getDocumentGroup = async (bucket, fileId) => {
    if (!mongoose.Types.ObjectId.isValid(fileId)) return null;

    const id = new mongoose.Types.ObjectId(fileId);
    const file = (await bucket.find({ _id: id }).toArray())[0];

    if (!file) return null;

    const logicalId = file.metadata?.logicalDocumentId || file._id;

    const versions = await bucket.find({
        $or: [
            { "metadata.logicalDocumentId": logicalId },
            { _id: logicalId }
        ]
    }).toArray();

    return { file, logicalId, versions };
};

// Upload a new document or a new version
const uploadDocument = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file"
            });
        }

        const project = await checkProjectAccess(req.params.projectId, req.user);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied"
            });
        }

        const bucket = getGridFS();

        let logicalId = new mongoose.Types.ObjectId();
        let version = 1;

        if (req.body.documentId) {
            const group = await getDocumentGroup(bucket, req.body.documentId);

            if (!group) {
                return res.status(404).json({
                    success: false,
                    message: "Original document not found"
                });
            }

            if (group.file.metadata.projectId.toString() !== project._id.toString()) {
                return res.status(403).json({
                    success: false,
                    message: "Document belongs to another project"
                });
            }

            logicalId = group.logicalId;
            version = Math.max(
                ...group.versions.map(file => file.metadata?.version || 1)
            ) + 1;
        }

        const uploadStream = bucket.openUploadStream(
            req.file.originalname,
            {
                contentType: req.file.mimetype,
                metadata: {
                    projectId: project._id,
                    uploadedBy: req.user._id,
                    description: req.body.description || "",
                    fileType: "document",
                    logicalDocumentId: logicalId,
                    version
                }
            }
        );

        await pipeline(
            Readable.from(req.file.buffer),
            uploadStream
        );

        res.status(201).json({
            success: true,
            message: version === 1
                ? "Document uploaded successfully"
                : `Document version ${version} uploaded successfully`,
            file: {
                id: uploadStream.id,
                logicalDocumentId: logicalId,
                name: uploadStream.filename,
                size: req.file.size,
                version
            }
        });

    } catch (error) {
        next(error);
    }
};

// Get project documents
const getDocuments = async (req, res, next) => {
    try {
        const project = await checkProjectAccess(req.params.projectId, req.user);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found or access denied"
            });
        }

        const bucket = getGridFS();

        const files = await bucket.find({
            "metadata.projectId": project._id,
            "metadata.fileType": "document"
        }).toArray();

        const groups = {};

        files.forEach(file => {
            const logicalId = (
                file.metadata?.logicalDocumentId || file._id
            ).toString();

            if (!groups[logicalId]) groups[logicalId] = [];

            groups[logicalId].push(file);
        });

        const result = files.map(file => {
            const logicalId = (
                file.metadata?.logicalDocumentId || file._id
            ).toString();

            const versions = groups[logicalId];
            const latestVersion = Math.max(
                ...versions.map(item => item.metadata?.version || 1)
            );

            return {
                id: file._id,
                logicalDocumentId: logicalId,
                name: file.filename,
                size: file.length,
                contentType: file.contentType,
                uploadedBy: file.metadata.uploadedBy,
                description: file.metadata.description,
                uploadedAt: file.uploadDate,
                version: file.metadata?.version || 1,
                isCurrent: (file.metadata?.version || 1) === latestVersion
            };
        });

        res.json({
            success: true,
            files: result
        });

    } catch (error) {
        next(error);
    }
};

// Get version history for a document
const getDocumentVersions = async (req, res, next) => {
    try {
        const bucket = getGridFS();
        const group = await getDocumentGroup(bucket, req.params.fileId);

        if (!group) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        const project = await checkProjectAccess(
            group.file.metadata.projectId.toString(),
            req.user
        );

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const versions = group.versions
            .sort((a, b) =>
                (b.metadata?.version || 1) - (a.metadata?.version || 1)
            )
            .map(file => ({
                id: file._id,
                name: file.filename,
                version: file.metadata?.version || 1,
                size: file.length,
                uploadedAt: file.uploadDate,
                uploadedBy: file.metadata.uploadedBy
            }));

        res.json({
            success: true,
            logicalDocumentId: group.logicalId,
            versions
        });

    } catch (error) {
        next(error);
    }
};

// Restore an older version by creating a new latest version
const restoreDocumentVersion = async (req, res, next) => {
    try {
        const bucket = getGridFS();
        const group = await getDocumentGroup(bucket, req.params.fileId);

        if (!group) {
            return res.status(404).json({
                success: false,
                message: "Document version not found"
            });
        }

        const project = await checkProjectAccess(
            group.file.metadata.projectId.toString(),
            req.user
        );

        if (!project) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const isOwner = project.owner.toString() === req.user._id.toString();
        const isUploader =
            group.file.metadata.uploadedBy.toString() === req.user._id.toString();

        if (!isOwner && !isUploader && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You cannot restore this document"
            });
        }

        const latestVersion = Math.max(
            ...group.versions.map(file => file.metadata?.version || 1)
        );

        const uploadStream = bucket.openUploadStream(
            group.file.filename,
            {
                contentType: group.file.contentType,
                metadata: {
                    ...group.file.metadata,
                    uploadedBy: req.user._id,
                    logicalDocumentId: group.logicalId,
                    version: latestVersion + 1,
                    restoredFrom: group.file._id
                }
            }
        );

        await pipeline(
            bucket.openDownloadStream(group.file._id),
            uploadStream
        );

        res.status(201).json({
            success: true,
            message: `Version restored as version ${latestVersion + 1}`,
            file: {
                id: uploadStream.id,
                logicalDocumentId: group.logicalId,
                name: uploadStream.filename,
                version: latestVersion + 1
            }
        });

    } catch (error) {
        next(error);
    }
};

// Download a document version
const downloadDocument = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.fileId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid file ID"
            });
        }

        const bucket = getGridFS();
        const fileId = new mongoose.Types.ObjectId(req.params.fileId);
        const file = (await bucket.find({ _id: fileId }).toArray())[0];

        if (!file) {
            return res.status(404).json({
                success: false,
                message: "File not found"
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

        bucket.openDownloadStream(fileId)
            .on("error", next)
            .pipe(res);

    } catch (error) {
        next(error);
    }
};

// Delete a document version
const deleteDocument = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.fileId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid file ID"
            });
        }

        const bucket = getGridFS();
        const fileId = new mongoose.Types.ObjectId(req.params.fileId);
        const file = (await bucket.find({ _id: fileId }).toArray())[0];

        if (!file) {
            return res.status(404).json({
                success: false,
                message: "File not found"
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

        const isOwner = project.owner.toString() === req.user._id.toString();

        if (!isUploader && !isOwner && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this document"
            });
        }

        await bucket.delete(fileId);

        res.json({
            success: true,
            message: "Document version deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadDocument,
    getDocuments,
    getDocumentVersions,
    restoreDocumentVersion,
    downloadDocument,
    deleteDocument
};
