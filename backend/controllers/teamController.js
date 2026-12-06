
const crypto = require("crypto");
const Project = require("../models/Project");
const User = require("../models/User");
const Invitation = require("../models/Invitation");
const Notification = require("../models/Notification");

// Check who can manage a project team
const canManageTeam = (project, user) => {
    const isOwner = project.owner.toString() === user._id.toString();

    const member = project.members.find(
        item => item.user.toString() === user._id.toString()
    );

    return isOwner || member?.role === "teamLeader";
};

// Send invitation
const inviteMember = async (req, res) => {
    try {
        const { email, role = "researcher" } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        if (!["researcher", "teamLeader", "professor"].includes(role)) {
            return res.status(400).json({
                message: "Invalid team role"
            });
        }

        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!canManageTeam(project, req.user)) {
            return res.status(403).json({
                message: "You cannot manage this project team"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        if (normalizedEmail === req.user.email.toLowerCase()) {
            return res.status(400).json({
                message: "You cannot invite yourself"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (!existingUser) {
            return res.status(404).json({
                message: "This email is not registered. Ask the researcher to create an account first."
            });
        }

        if (
            project.owner.toString() === existingUser._id.toString() ||
            project.members.some(
                member => member.user.toString() === existingUser._id.toString()
            )
        ) {
            return res.status(409).json({
                message: "This user is already a project member"
            });
        }

        const existingInvitation = await Invitation.findOne({
            project: project._id,
            email: normalizedEmail,
            status: "pending",
            expiresAt: { $gt: new Date() }
        });

        if (existingInvitation) {
            return res.status(409).json({
                message: "An invitation is already pending"
            });
        }

        const rawToken = crypto.randomBytes(32).toString("hex");

        const invitation = await Invitation.create({
            project: project._id,
            email: normalizedEmail,
            invitedBy: req.user._id,
            role,
            tokenHash: crypto
                .createHash("sha256")
                .update(rawToken)
                .digest("hex"),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });

        // Notify the invited user
        try {
            await Notification.create({
                recipient: existingUser._id,
                sender: req.user._id,
                project: project._id,
                invitation: invitation._id,
                type: "team_invitation",
                title: "Project Invitation",
                message: `${req.user.name || "A researcher"} invited you to join ${project.title}.`,
                link: "/teams"
            });
        } catch (notificationError) {
            console.error(
                "Invitation notification error:",
                notificationError.message
            );
        }

        res.status(201).json({
            message: "Invitation created successfully",
            invitationId: invitation._id,
            invitationToken: rawToken,
            expiresAt: invitation.expiresAt
        });

    } catch (error) {
        console.error("Invitation error:", error.message);
        res.status(500).json({
            message: "Unable to create invitation"
        });
    }
};

// View project members
const getTeamMembers = async (req, res) => {
    try {
        const project = await Project.findById(req.params.projectId)
            .populate("owner", "name email profileImage")
            .populate("members.user", "name email profileImage institution");

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner =
            project.owner._id.toString() === req.user._id.toString();

        const isMember = project.members.some(
            member => member.user._id.toString() === req.user._id.toString()
        );

        if (!isOwner && !isMember && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.json({
            owner: project.owner,
            members: project.members,
            totalMembers: project.members.length + 1
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch team members"
        });
    }
};

// Find an invitation using its ID (new flow) or its original token (legacy flow).
const findUserInvitation = async (req) => {
    let invitation;

    if (req.params.invitationId) {
        invitation = await Invitation.findById(req.params.invitationId);
    } else {
        const tokenHash = crypto
            .createHash("sha256")
            .update(req.body.token || "")
            .digest("hex");

        invitation = await Invitation.findOne({ tokenHash }).select("+tokenHash");
    }

    if (!invitation) {
        return { error: "Invitation not found", statusCode: 404 };
    }

    if (invitation.email.toLowerCase() !== req.user.email.toLowerCase()) {
        return {
            error: "This invitation belongs to another email address",
            statusCode: 403
        };
    }

    if (invitation.status !== "pending") {
        return {
            error: "This invitation has already been handled",
            statusCode: 400
        };
    }

    if (invitation.expiresAt <= new Date()) {
        invitation.status = "expired";
        await invitation.save();

        await Notification.updateMany(
            {
                invitation: invitation._id,
                recipient: req.user._id
            },
            { isRead: true }
        );

        return {
            error: "Invitation has expired",
            statusCode: 400
        };
    }

    return { invitation };
};

// Accept invitation from a notification or using the legacy token endpoint.
const acceptInvitation = async (req, res) => {
    try {
        const result = await findUserInvitation(req);

        if (result.error) {
            return res.status(result.statusCode).json({
                message: result.error
            });
        }

        const invitation = result.invitation;
        const project = await Project.findById(invitation.project);

        if (!project) {
            invitation.status = "expired";
            await invitation.save();

            return res.status(404).json({
                message: "Project no longer exists"
            });
        }

        const alreadyMember = project.members.some(
            member => member.user.toString() === req.user._id.toString()
        );

        if (
            project.owner.toString() === req.user._id.toString() ||
            alreadyMember
        ) {
            invitation.status = "accepted";
            await invitation.save();

            await Notification.updateMany(
                {
                    invitation: invitation._id,
                    recipient: req.user._id
                },
                { isRead: true }
            );

            return res.status(409).json({
                message: "You are already a project member"
            });
        }

        project.members.push({
            user: req.user._id,
            role: invitation.role
        });

        await project.save();

        invitation.status = "accepted";
        await invitation.save();

        // Mark the invitation notification as read after the response.
        await Notification.updateMany(
            {
                invitation: invitation._id,
                recipient: req.user._id
            },
            { isRead: true }
        );

        // Notify the project owner.
        try {
            await Notification.create({
                recipient: project.owner,
                sender: req.user._id,
                project: project._id,
                invitation: invitation._id,
                type: "team_invitation",
                title: "Invitation Accepted",
                message: `${req.user.name || "A researcher"} accepted your invitation to join ${project.title}.`,
                link: "/teams"
            });
        } catch (notificationError) {
            console.error(
                "Acceptance notification error:",
                notificationError.message
            );
        }

        res.json({
            message: "Invitation accepted successfully",
            projectId: project._id
        });

    } catch (error) {
        console.error("Accept invitation error:", error.message);
        res.status(500).json({
            message: "Unable to accept invitation"
        });
    }
};

// Reject invitation from a notification or using the legacy token endpoint.
const rejectInvitation = async (req, res) => {
    try {
        const result = await findUserInvitation(req);

        if (result.error) {
            return res.status(result.statusCode).json({
                message: result.error
            });
        }

        const invitation = result.invitation;

        invitation.status = "rejected";
        await invitation.save();

        await Notification.updateMany(
            {
                invitation: invitation._id,
                recipient: req.user._id
            },
            { isRead: true }
        );

        res.json({
            message: "Invitation rejected successfully"
        });

    } catch (error) {
        console.error("Reject invitation error:", error.message);
        res.status(500).json({
            message: "Unable to reject invitation"
        });
    }
};

// Get pending invitations for a project
const getPendingInvitations = async (req, res) => {
    try {
        const { projectId } = req.params;

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!canManageTeam(project, req.user)) {
            return res.status(403).json({
                message: "You cannot view pending invitations"
            });
        }

        const invitations = await Invitation.find({
            project: projectId,
            status: "pending",
            expiresAt: { $gt: new Date() }
        })
            .select("_id email role expiresAt createdAt")
            .sort({ createdAt: -1 });

        res.json({ invitations });

    } catch (error) {
        console.error("Fetch invitations error:", error.message);
        res.status(500).json({
            message: "Unable to fetch pending invitations"
        });
    }
};

// Cancel a pending invitation
const cancelInvitation = async (req, res) => {
    try {
        const { projectId, invitationId } = req.params;

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!canManageTeam(project, req.user)) {
            return res.status(403).json({
                message: "You cannot manage this project team"
            });
        }

        const invitation = await Invitation.findOne({
            _id: invitationId,
            project: projectId,
            status: "pending"
        });

        if (!invitation) {
            return res.status(404).json({
                message: "Pending invitation not found"
            });
        }

        invitation.status = "cancelled";
        await invitation.save();

        // Remove the corresponding invitation notification
        const invitedUser = await User.findOne({
            email: invitation.email
        });

        if (invitedUser) {
            await Notification.deleteMany({
                recipient: invitedUser._id,
                invitation: invitation._id,
                type: "team_invitation"
            });
        }

        res.json({
            message: "Invitation cancelled successfully"
        });

    } catch (error) {
        console.error("Cancel invitation error:", error.message);
        res.status(500).json({
            message: "Unable to cancel invitation"
        });
    }
};

// Change member role
const updateMemberRole = async (req, res) => {
    try {
        const { role } = req.body;

        if (!["researcher", "teamLeader", "professor"].includes(role)) {
            return res.status(400).json({
                message: "Invalid team role"
            });
        }

        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (
            project.owner.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "Only the project owner can change member roles"
            });
        }

        const member = project.members.find(
            item => item.user.toString() === req.params.userId
        );

        if (!member) {
            return res.status(404).json({
                message: "Team member not found"
            });
        }

        member.role = role;
        await project.save();

        res.json({
            message: "Member role updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update member role"
        });
    }
};

// Remove member
const removeMember = async (req, res) => {
    try {
        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner =
            project.owner.toString() === req.user._id.toString();

        const isLeader = project.members.some(
            member =>
                member.user.toString() === req.user._id.toString() &&
                member.role === "teamLeader"
        );

        if (!isOwner && !isLeader && req.user.role !== "admin") {
            return res.status(403).json({
                message: "You cannot remove team members"
            });
        }

        const memberExists = project.members.some(
            member => member.user.toString() === req.params.userId
        );

        if (!memberExists) {
            return res.status(404).json({
                message: "Team member not found"
            });
        }

        if (
            !isOwner &&
            req.params.userId === project.owner.toString()
        ) {
            return res.status(403).json({
                message: "Project owner cannot be removed"
            });
        }

        if (
            !isOwner &&
            req.params.userId === req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Team leaders cannot remove themselves"
            });
        }

        project.members = project.members.filter(
            member => member.user.toString() !== req.params.userId
        );

        await project.save();

        res.json({
            message: "Team member removed successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to remove team member"
        });
    }
};

// Export controller functions
module.exports = {
    inviteMember,
    getTeamMembers,
    getPendingInvitations,
    acceptInvitation,
    rejectInvitation,
    cancelInvitation,
    updateMemberRole,
    removeMember
};
