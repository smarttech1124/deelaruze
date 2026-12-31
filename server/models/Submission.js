const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    artistName: {
      type: String,
      required: [true, 'Artist name is required'],
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Country of residence is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    instagram: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    images: [
      {
        url: {
          type: String,
          required: true,
        },
        publicId: {
          type: String,
          required: true,
        },
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'reviewing', 'approved', 'rejected'],
      default: 'pending',
    },
    notes: {
      type: String,
      trim: true,
    },
    reviewedAt: {
      type: Date,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
submissionSchema.index({ status: 1, createdAt: -1 });
submissionSchema.index({ email: 1 });

module.exports = mongoose.model('Submission', submissionSchema);