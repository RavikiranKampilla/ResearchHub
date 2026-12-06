
const mongoose = require("mongoose");

const referenceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    authors: [{
      type: String,
      trim: true,
    }],

    publication: {
      type: String,
      trim: true,
      default: "",
    },

    publicationYear: {
      type: Number,
      min: 1000,
      max: 9999,
    },

    doi: {
      type: String,
      trim: true,
      default: "",
    },

    url: {
      type: String,
      trim: true,
      default: "",
    },

    referenceType: {
      type: String,
      enum: [
        "journal",
        "conference",
        "book",
        "website",
        "thesis",
        "other",
      ],
      default: "journal",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

referenceSchema.index({ project: 1, title: 1 });

module.exports = mongoose.model("Reference", referenceSchema);
