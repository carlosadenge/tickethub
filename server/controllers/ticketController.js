const QRCode = require("qrcode");
const Ticket = require("../models/Ticket");

// Turns a ticket into a plain object with a QR image attached
const withQrCode = async (ticket) => {
  const qrCode = await QRCode.toDataURL(ticket.code, { width: 300, margin: 2 });
  return { ...ticket.toObject(), qrCode };
};

const getMyTickets = async (req, res) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.order) filter.order = String(req.query.order);

    const tickets = await Ticket.find(filter)
      .populate("event", "title venue city date")
      .sort({ createdAt: -1 });

    const ticketsWithQr = await Promise.all(tickets.map(withQrCode));

    res.json(ticketsWithQr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.id,
      owner: req.user._id,
    }).populate("event", "title venue city date");

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.json(await withQrCode(ticket));
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Ticket not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

const scanTicket = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res
        .status(400)
        .json({ valid: false, message: "Ticket code is required" });
    }

    const ticket = await Ticket.findOne({ code: String(code) })
      .populate("event", "title organizer")
      .populate("owner", "name");

    // Organizers scan for themselves; scanners scan for the organizer who created them
    const organizerId =
      req.user.role === "organizer" ? req.user._id : req.user.createdBy;

    // Same message whether the code doesn't exist or belongs to someone else's event
    if (
      !ticket ||
      !organizerId ||
      String(ticket.event.organizer) !== String(organizerId)
    ) {
      return res
        .status(404)
        .json({ valid: false, message: "Invalid ticket for this event" });
    }

    if (ticket.status === "used") {
      return res.status(409).json({
        valid: false,
        message: "Ticket already used",
        usedAt: ticket.usedAt,
      });
    }

    // Mark it used in one step, so two scanners can't both accept the same ticket
    const updated = await Ticket.findOneAndUpdate(
      { _id: ticket._id, status: "valid" },
      { status: "used", usedAt: new Date(), scannedBy: req.user._id },
      { new: true }
    );

    if (!updated) {
      return res
        .status(409)
        .json({ valid: false, message: "Ticket already used" });
    }

    res.json({
      valid: true,
      message: "Ticket is valid. Entry allowed.",
      ticketType: ticket.ticketType,
      event: ticket.event.title,
      holder: ticket.owner.name,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMyTickets, getTicketById, scanTicket };