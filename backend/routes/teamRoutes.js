
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    inviteMember,
    getTeamMembers,
    getPendingInvitations,
    acceptInvitation,
    rejectInvitation,
    updateMemberRole,
    removeMember,
    cancelInvitation
} = require("../controllers/teamController");

router.use(protect);

// Create an invitation
router.post("/:projectId/invite", inviteMember);

// Get pending invitations for a project
router.get("/:projectId/invitations", getPendingInvitations);

// Accept invitation using its ID (notification flow)
router.post(
    "/invitations/:invitationId/accept",
    acceptInvitation
);

// Reject invitation using its ID (notification flow)
router.post(
    "/invitations/:invitationId/reject",
    rejectInvitation
);

// Existing token-based invitation endpoints
router.post("/invitations/accept", acceptInvitation);
router.post("/invitations/reject", rejectInvitation);

// Cancel a pending invitation
router.delete(
    "/:projectId/invitations/:invitationId",
    cancelInvitation
);

// Get team members
router.get("/:projectId/members", getTeamMembers);

// Update member role
router.put(
    "/:projectId/members/:userId/role",
    updateMemberRole
);

// Remove team member
router.delete(
    "/:projectId/members/:userId",
    removeMember
);

module.exports = router;
