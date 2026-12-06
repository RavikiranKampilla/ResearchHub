
const mongoose = require("mongoose");
const { getGridFS } = require("../config/gridfs");
const Project = require("../models/Project");

// Existing AI chat functionality
const chatWithAI = async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a message.",
      });
    }

    const conversation = messages
      .slice(-12)
      .filter(
        (message) =>
          ["user", "model"].includes(message.role) &&
          typeof message.text === "string" &&
          message.text.trim()
      )
      .map((message) => ({
        role: message.role,
        parts: [{ text: message.text.trim() }],
      }));

    if (
      conversation.length === 0 ||
      conversation[conversation.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        success: false,
        message: "Your latest message must be from the user.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured.",
      });
    }

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: conversation,
      config: {
        systemInstruction:
          "You are an AI research assistant. Help researchers understand research topics, explain concepts, summarize information, suggest research directions, and answer academic questions. Give clear, accurate and structured answers. Do not invent research papers, citations or facts.",
      },
    });

    return res.status(200).json({
      success: true,
      reply: response.text,
    });
  } catch (error) {
    console.error("AI Assistant Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate a response. Please try again.",
    });
  }
};

// Extract text from an uploaded GridFS document
const extractDocumentText = async (file, bucket) => {
  const chunks = [];

  await new Promise((resolve, reject) => {
    bucket.openDownloadStream(file._id)
      .on("data", (chunk) => chunks.push(chunk))
      .on("end", resolve)
      .on("error", reject);
  });

  const buffer = Buffer.concat(chunks);
  const filename = file.filename.toLowerCase();

  if (filename.endsWith(".pdf") ||
      file.contentType === "application/pdf") {
    const pdfParse = require("pdf-parse");
    const result = await pdfParse(buffer);
    return result.text;
  }

  if (filename.endsWith(".docx") ||
      file.contentType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const mammoth = require("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error("Only PDF and DOCX files are supported.");
};

// Analyze uploaded research paper
const analyzePaper = async (req, res) => {
  try {
    const { fileId } = req.params;
    const question =
      req.body.question ||
      "Summarize this research paper, including its key findings, methodology, research gaps, limitations and future directions.";

    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured.",
      });
    }

    const bucket = getGridFS();
    const id = new mongoose.Types.ObjectId(fileId);

    const file = (await bucket.find({ _id: id }).toArray())[0];

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "Research paper not found.",
      });
    }

    const projectId = file.metadata?.projectId;

    if (!projectId) {
      return res.status(403).json({
        success: false,
        message: "Document is not associated with a project.",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isOwner =
      project.owner.toString() === req.user._id.toString();

    const isMember = project.members.some(
      (member) =>
        member.user.toString() === req.user._id.toString()
    );

    if (!isOwner && !isMember && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this research paper.",
      });
    }

    if (file.length > 15 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: "File is too large for analysis. Maximum size is 15 MB.",
      });
    }

    const extractedText = await extractDocumentText(file, bucket);

    if (!extractedText || !extractedText.trim()) {
      return res.status(400).json({
        success: false,
        message: "No readable text found. Scanned PDFs may require OCR.",
      });
    }

    const paperText = extractedText.slice(0, 30000);

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `You are an academic research assistant.
Analyze the following uploaded research paper.

User's question:
${question}

Research paper:
${paperText}

Provide a clear, structured answer based only on the supplied paper.
Do not invent facts, citations or findings.
If information is missing, explicitly mention that.

Organize the answer with useful headings and bullet points.`,
            },
          ],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      filename: file.filename,
      reply: response.text,
      message: "Research paper analyzed successfully.",
    });
  } catch (error) {
    console.error("Paper Analysis Error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to analyze research paper.",
    });
  }
};

module.exports = {
  chatWithAI,
  analyzePaper,
};
