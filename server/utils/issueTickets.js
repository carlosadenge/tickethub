const Event = require("../models/Event");
const Order = require("../models/Order");
const Ticket = require("../models/Ticket");

const issueTickets = async (orderId) => {
  // Claim the order. If tickets were already issued, this finds nothing and we stop.
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: "paid", ticketsIssued: false },
    { ticketsIssued: true },
    { new: true }
  );
  if (!order) return;

  const event = await Event.findById(order.event);
  const reserved = [];

  try {
    for (const item of order.items) {
      const ticketType = event.ticketTypes.find((t) => t.name === item.ticketType);
      if (!ticketType) {
        throw new Error(`${item.ticketType} no longer exists`);
      }

      // Only add to "sold" if enough tickets are still left. Done in one step,
      // so two buyers can never take the same last ticket.
      const result = await Event.updateOne(
        {
          _id: event._id,
          ticketTypes: {
            $elemMatch: {
              name: item.ticketType,
              sold: { $lte: ticketType.quantity - item.quantity },
            },
          },
        },
        { $inc: { "ticketTypes.$.sold": item.quantity } }
      );

      if (result.modifiedCount === 0) {
        throw new Error(`${item.ticketType} sold out`);
      }
      reserved.push(item);
    }
  } catch (error) {
    // Undo anything we reserved, and flag the order so you know to refund
    for (const item of reserved) {
      await Event.updateOne(
        { _id: event._id, "ticketTypes.name": item.ticketType },
        { $inc: { "ticketTypes.$.sold": -item.quantity } }
      );
    }

    await Order.updateOne(
      { _id: order._id },
      {
        ticketsIssued: false,
        failureReason: "Payment received but tickets sold out. Refund needed.",
      }
    );

    console.error("Could not issue tickets:", error.message);
    return;
  }

  const tickets = [];
  for (const item of order.items) {
    for (let i = 0; i < item.quantity; i++) {
      tickets.push({
        event: order.event,
        owner: order.buyer,
        order: order._id,
        ticketType: item.ticketType,
        price: item.price,
      });
    }
  }

  await Ticket.insertMany(tickets);
};

module.exports = { issueTickets };