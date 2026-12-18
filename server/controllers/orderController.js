const Event = require("../models/Event");
const Order = require("../models/Order");
const { formatPhone, stkPush } = require("../utils/mpesa");
const { issueTickets } = require("../utils/issueTickets");

const createOrder = async (req, res) => {
  try {
    const { eventId, items, phone } = req.body;

    if (!eventId || !Array.isArray(items) || items.length === 0 || !phone) {
      return res
        .status(400)
        .json({ message: "Event, tickets and phone number are required" });
    }

    const formattedPhone = formatPhone(phone);
    if (!formattedPhone) {
      return res.status(400).json({ message: "Enter a valid Safaricom phone number" });
    }

    const event = await Event.findById(eventId);
    if (!event || event.status !== "published") {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.date < new Date()) {
      return res.status(400).json({ message: "This event has already taken place" });
    }

    const orderItems = [];
    const seenTypes = new Set();
    let totalAmount = 0;

    for (const item of items) {
      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return res
          .status(400)
          .json({ message: "You can buy between 1 and 10 tickets of each type" });
      }

      if (seenTypes.has(item.ticketType)) {
        return res
          .status(400)
          .json({ message: `${item.ticketType} is listed more than once` });
      }
      seenTypes.add(item.ticketType);

      const ticketType = event.ticketTypes.find((t) => t.name === item.ticketType);
      if (!ticketType) {
        return res
          .status(400)
          .json({ message: `Ticket type "${item.ticketType}" does not exist` });
      }

      const available = ticketType.quantity - ticketType.sold;
      if (quantity > available) {
        return res
          .status(400)
          .json({ message: `Only ${available} ${ticketType.name} ticket(s) left` });
      }

      orderItems.push({
        ticketType: ticketType.name,
        quantity,
        price: ticketType.price,
      });
      totalAmount += ticketType.price * quantity;
    }

    if (totalAmount < 1) {
      return res
        .status(400)
        .json({ message: "Free events are not supported yet" });
    }

    const order = await Order.create({
      buyer: req.user._id,
      event: event._id,
      items: orderItems,
      totalAmount,
      phone: formattedPhone,
    });

    // Send the payment prompt to the buyer's phone
    try {
      const mpesaResponse = await stkPush({
        phone: formattedPhone,
        amount: totalAmount,
        accountReference: "TicketHub",
        description: "Event tickets",
      });

      order.checkoutRequestId = mpesaResponse.CheckoutRequestID;
      order.merchantRequestId = mpesaResponse.MerchantRequestID;
      await order.save();

      return res.status(201).json({
        message: "Payment request sent. Check your phone and enter your M-Pesa PIN.",
        order,
      });
    } catch (mpesaError) {
      console.error(
        "STK Push failed:",
        mpesaError.response ? mpesaError.response.data : mpesaError.message
      );

      order.status = "failed";
      order.failureReason = "Could not start the M-Pesa payment";
      await order.save();

      return res
        .status(502)
        .json({ message: "Could not start the M-Pesa payment. Please try again." });
    }
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

// Safaricom calls this after the buyer pays, cancels, or the request times out
const mpesaCallback = async (req, res) => {
  const accepted = { ResultCode: 0, ResultDesc: "Accepted" };

  try {
    if (req.query.secret !== process.env.MPESA_CALLBACK_SECRET) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const callback = req.body && req.body.Body && req.body.Body.stkCallback;
    if (!callback) {
      return res.json(accepted);
    }

    console.log("M-Pesa callback received:", JSON.stringify(callback));

    const order = await Order.findOne({
      checkoutRequestId: callback.CheckoutRequestID,
    });

    // Only update orders that are still pending, so repeat messages are harmless
    if (order && order.status === "pending") {
      if (callback.ResultCode === 0) {
        const metadata =
          (callback.CallbackMetadata && callback.CallbackMetadata.Item) || [];
        const receipt = metadata.find((item) => item.Name === "MpesaReceiptNumber");

        order.status = "paid";
        order.mpesaReceipt = receipt ? receipt.Value : undefined;
      } else {
        order.status = "failed";
        order.failureReason = callback.ResultDesc;
      }
            await order.save();

      if (order.status === "paid") {
        await issueTickets(order._id);
      }
    }

    res.json(accepted);
  } catch (error) {
    console.error("Callback error:", error.message);
    res.json(accepted);
  }
};

// Lets the frontend check on an order (only the buyer can see their own)
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      buyer: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createOrder, mpesaCallback, getOrderById };