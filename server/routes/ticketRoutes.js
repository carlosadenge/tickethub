const express = require("express");
const {
  getMyTickets,
  getTicketById,
  scanTicket,
} = require("../controllers/ticketController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/my", protect, getMyTickets);
router.post("/scan", protect, authorize("organizer", "scanner"), scanTicket);
router.get("/:id", protect, getTicketById);

module.exports = router;