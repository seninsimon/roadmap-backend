const express = require('express');
const router = express.Router();
const {
  generateRoadmap,
  saveRoadmap,
  getRoadmaps,
  getRoadmap,
  updateTask,
  deleteRoadmap
} = require('../controllers/roadmapController');

router.post('/generate', generateRoadmap);
router.post('/save', saveRoadmap);
router.get('/', getRoadmaps);
router.get('/:id', getRoadmap);
router.put('/:id/task', updateTask);
router.delete('/:id', deleteRoadmap);

module.exports = router;