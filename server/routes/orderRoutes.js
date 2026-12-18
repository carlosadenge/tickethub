const express = require("express");
const {
  createOrder,
  mpesaCallback,
  getOrderById,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/checkout", protect, createOrder);
router.post("/mpesa-callback", mpesaCallback);
router.get("/:id", protect, getOrderById);

module.exports = router;