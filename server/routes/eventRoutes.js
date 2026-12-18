const express = require("express");
const {
  createEvent,
  getEvents,
  getEventById,
  getMyEvents,
} = require("../controllers/eventController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getEvents);
router.get("/mine", protect, authorize("organizer"), getMyEvents);
router.get("/:id", getEventById);
router.post("/", protect, authorize("organizer"), createEvent);

module.exports = router;