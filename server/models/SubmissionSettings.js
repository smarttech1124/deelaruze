const mongoose = require('mongoose');

const DEFAULT_ANNOUNCEMENT =
  'Call for artists for next THEEZ ARE OUR STREETZ Volume 6 opens January 2027';

const submissionSettingsSchema = new mongoose.Schema(
  {
    // Singleton guard — always the same key so only one document ever exists
    key: {
      type: String,
      default: 'submission-settings',
      unique: true,
    },
    // Whether the public submission form accepts new entries
    formActive: {
      type: Boolean,
      default: false,
    },
    // Announcement shown on the Submit page (e.g. "Call for Artists...")
    announcement: {
      type: String,
      trim: true,
      default: DEFAULT_ANNOUNCEMENT,
    },
    // Email that receives a notification for every new submission
    notificationEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
  },
  { timestamps: true }
);

// Fetch the one settings document, creating it with defaults on first run.
submissionSettingsSchema.statics.getSingleton = async function () {
  let settings = await this.findOne({ key: 'submission-settings' });
  if (!settings) {
    settings = await this.create({ key: 'submission-settings' });
  }
  return settings;
};

module.exports = mongoose.model('SubmissionSettings', submissionSettingsSchema);
