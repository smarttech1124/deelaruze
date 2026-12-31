const Submission = require('../models/Submission');
const SubmissionSettings = require('../models/SubmissionSettings');
const cloudinary = require('../config/cloudinary');
const { sendEmail, sendRawEmail } = require('../utils/email');

// @desc    Create submission
// @route   POST /api/submissions
// @access  Public
exports.createSubmission = async (req, res) => {
  try {
    // Respect the admin form-activation toggle
    const settings = await SubmissionSettings.getSingleton();
    if (!settings.formActive) {
      return res.status(403).json({
        success: false,
        message: 'Submissions are currently closed.',
      });
    }

    const { artistName, country, instagram, email } = req.body;

    const submission = await Submission.create({
      artistName,
      country,
      instagram,
      email,
    });

    // Shared template variables
    const handle = (instagram || '').replace(/^@/, '').trim();
    const instagramDisplay = instagram ? (instagram.startsWith('@') ? instagram : `@${instagram}`) : '—';
    const instagramUrl = handle ? `https://instagram.com/${handle}` : '';
    const submittedAt = new Date(submission.createdAt).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const adminUrl = `${process.env.CLIENT_URL || ''}/admin/submissions`;

    // Notify the designated admin recipient of the new submission
    const adminRecipient = settings.notificationEmail || process.env.ADMIN_EMAIL;
    if (adminRecipient && process.env.SUBMISSION_ADMIN_TEMPLATE_ID) {
      await sendEmail({
        to: adminRecipient,
        replyTo: email,
        templateId: process.env.SUBMISSION_ADMIN_TEMPLATE_ID,
        variables: {
          artistName,
          country,
          email,
          instagram: instagramDisplay,
          instagramUrl,
          hasInstagram: !!handle,
          submittedAt,
          adminUrl,
        },
      });
    }

    // Send confirmation email to the artist
    if (process.env.SUBMISSION_CONFIRMATION_TEMPLATE_ID) {
      await sendEmail({
        to: email,
        templateId: process.env.SUBMISSION_CONFIRMATION_TEMPLATE_ID,
        variables: {
          name: artistName,
          country,
          email,
          instagram: instagramDisplay,
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Submission received successfully',
      data: submission,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating submission',
      error: error.message,
    });
  }
};

// @desc    Get all submissions
// @route   GET /api/submissions
// @access  Private/Admin
exports.getAllSubmissions = async (req, res) => {
  try {
    const { status, sort = '-createdAt', limit = 50 } = req.query;

    const query = status ? { status } : {};

    const submissions = await Submission.find(query)
      .sort(sort)
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: submissions.length,
      data: submissions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching submissions',
      error: error.message,
    });
  }
};

// @desc    Get single submission
// @route   GET /api/submissions/:id
// @access  Private/Admin
exports.getSubmission = async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    res.json({
      success: true,
      data: submission,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching submission',
      error: error.message,
    });
  }
};

// @desc    Update submission status
// @route   PUT /api/submissions/:id/status
// @access  Private/Admin
exports.updateSubmissionStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    submission.status = status;
    submission.notes = notes;
    submission.reviewedAt = Date.now();
    submission.reviewedBy = req.user?._id;

    await submission.save();

    // Send status update email
    let emailSubject = '';
    let emailText = '';

    if (status === 'approved') {
      emailSubject = 'Your Submission Was Approved! - Deelaruze';
      emailText = `Hi ${submission.artistName},\n\nGreat news! Your submission has been approved. We'll be in touch soon to discuss next steps.\n\nDeelaruze Team`;
    } else if (status === 'rejected') {
      emailSubject = 'Submission Update - Deelaruze';
      emailText = `Hi ${submission.artistName},\n\nThank you for your submission. Unfortunately, it doesn't fit our current publication plans. We encourage you to submit again in the future!\n\nDeelaruze Team`;
    }

    if (emailSubject) {
      await sendRawEmail({
        to: submission.email,
        subject: emailSubject,
        text: emailText,
      });
    }

    res.json({
      success: true,
      data: submission,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating submission',
      error: error.message,
    });
  }
};

// @desc    Delete submission
// @route   DELETE /api/submissions/:id
// @access  Private/Admin
exports.deleteSubmission = async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    // Delete images from Cloudinary
    for (const image of submission.images) {
      await cloudinary.uploader.destroy(image.publicId);
    }

    await submission.deleteOne();

    res.json({
      success: true,
      message: 'Submission deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting submission',
      error: error.message,
    });
  }
};

// @desc    Get public submission settings (form state + announcement)
// @route   GET /api/submissions/settings
// @access  Public
exports.getPublicSettings = async (req, res) => {
  try {
    const settings = await SubmissionSettings.getSingleton();
    res.json({
      success: true,
      data: {
        formActive: settings.formActive,
        announcement: settings.announcement,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching submission settings',
      error: error.message,
    });
  }
};

// @desc    Get full submission settings (incl. notification email)
// @route   GET /api/submissions/settings/admin
// @access  Private/Admin
exports.getAdminSettings = async (req, res) => {
  try {
    const settings = await SubmissionSettings.getSingleton();
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching submission settings',
      error: error.message,
    });
  }
};

// @desc    Update submission settings
// @route   PUT /api/submissions/settings
// @access  Private/Admin
exports.updateSettings = async (req, res) => {
  try {
    const { formActive, announcement, notificationEmail } = req.body;
    const settings = await SubmissionSettings.getSingleton();

    if (formActive !== undefined) settings.formActive = !!formActive;
    if (announcement !== undefined) settings.announcement = announcement;
    if (notificationEmail !== undefined) settings.notificationEmail = notificationEmail;

    await settings.save();

    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating submission settings',
      error: error.message,
    });
  }
};