const mongoose = require("mongoose");
const Message = require("../models/Message");
const User = require("../models/User");
const Notification = require("../models/Notification");

const toMessageResponse = (message, currentUserId) => {
  const sender = message.sender && typeof message.sender === "object" ? message.sender : null;
  const receiver = message.receiver && typeof message.receiver === "object" ? message.receiver : null;
  const senderId = String(sender?._id || message.sender);
  const receiverId = String(receiver?._id || message.receiver);

  return {
    id: String(message._id),
    senderId,
    senderName: sender?.name || "",
    receiverId,
    receiverName: receiver?.name || "",
    content: message.content,
    sentAt: message.createdAt || message.updatedAt,
    read: Boolean(message.read),
    isMine: senderId === String(currentUserId),
  };
};

const getContacts = async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id },
      isActive: true,
    })
      .select("name email role institution")
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      contacts: users.map((user) => ({
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role || "researcher",
        institution: user.institution || "",
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid contact ID." });
    }

    const contact = await User.findOne({ _id: userId, isActive: true }).select("_id");
    if (!contact) return res.status(404).json({ message: "Contact not found." });

    const currentUserId = req.user._id;
    const conversation = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId },
      ],
    })
      .populate("sender", "name")
      .populate("receiver", "name")
      .sort({ createdAt: 1 })
      .lean();

    await Message.updateMany(
      { sender: userId, receiver: currentUserId, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    const markedConversation = conversation.map((message) => ({
      ...message,
      read:
        String(message.sender?._id || message.sender) === String(userId) &&
        String(message.receiver?._id || message.receiver) === String(currentUserId)
          ? true
          : Boolean(message.read),
    }));

    return res.status(200).json({
      messages: markedConversation.map((message) => toMessageResponse(message, currentUserId)),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    const trimmedContent = typeof content === "string" ? content.trim() : "";

    if (!mongoose.isValidObjectId(receiverId)) {
      return res.status(400).json({ message: "A valid recipient is required." });
    }
    if (!trimmedContent) {
      return res.status(400).json({ message: "Please enter a message." });
    }
    if (trimmedContent.length > 5000) {
      return res.status(400).json({ message: "Messages cannot exceed 5000 characters." });
    }
    if (String(receiverId) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot send a message to yourself." });
    }

    const recipient = await User.findOne({ _id: receiverId, isActive: true }).select("_id");
    if (!recipient) return res.status(404).json({ message: "Recipient not found." });

    const message = await Message.create({
      sender: req.user._id,
      receiver: receiverId,
      content: trimmedContent,
    });

    const populated = await Message.findById(message._id)
      .populate("sender", "name")
      .populate("receiver", "name")
      .lean();

    // Create an in-app notification for the recipient.
    try {
      await Notification.create({
        recipient: receiverId,
        sender: req.user._id,
        type: "message",
        title: `New message from ${req.user.name || "a researcher"}`,
        message: trimmedContent.length > 120
          ? `${trimmedContent.slice(0, 117)}...`
          : trimmedContent,
        link: "/messages",
      });
    } catch (notificationError) {
      // Do not fail message delivery if notification creation has a separate issue.
      console.error("Message notification creation failed:", notificationError.message);
    }

    return res.status(201).json({
      message: toMessageResponse(populated, req.user._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getUnreadMessages = async (req, res) => {
  try {
    const messages = await Message.find({ receiver: req.user._id, read: false })
      .populate("sender", "name")
      .populate("receiver", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      messages: messages.map((message) => toMessageResponse(message, req.user._id)),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    if (!mongoose.isValidObjectId(messageId)) {
      return res.status(400).json({ message: "Invalid message ID." });
    }

    const message = await Message.findOneAndUpdate(
      { _id: messageId, receiver: req.user._id },
      { $set: { read: true, readAt: new Date() } },
      { new: true }
    )
      .populate("sender", "name")
      .populate("receiver", "name")
      .lean();

    if (!message) {
      return res.status(404).json({ message: "Message not found." });
    }

    return res.status(200).json({
      message: toMessageResponse(message, req.user._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getContacts,
  getConversation,
  sendMessage,
  getUnreadMessages,
  markAsRead,
};
