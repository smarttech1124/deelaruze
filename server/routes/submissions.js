const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  createSubmission,
  getAllSubmissions,
  getSubmission,
  updateSubmissionStatus,
  deleteSubmission,
  getPublicSettings,
  getAdminSettings,
  updateSettings,
} = require('../controllers/submissionController');
const { protect, authorize } = require('../middleware/auth');

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '-' + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files allowed'), false);
    }
  },
});

// Public routes
router.post('/', upload.array('images', 10), createSubmission);
router.get('/settings', getPublicSettings);

// Protected routes (admin only) — /settings must be declared before /:id
router.get('/settings/admin', protect, authorize('admin'), getAdminSettings);
router.put('/settings', protect, authorize('admin'), updateSettings);
router.get('/', protect, authorize('admin'), getAllSubmissions);
router.get('/:id', protect, authorize('admin'), getSubmission);
router.put('/:id/status', protect, authorize('admin'), updateSubmissionStatus);
router.delete('/:id', protect, authorize('admin'), deleteSubmission);

module.exports = router;
