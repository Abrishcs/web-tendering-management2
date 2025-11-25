const express = require('express');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Basic evaluation routes
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Evaluations route - to be implemented'
  });
});

module.exports = router;