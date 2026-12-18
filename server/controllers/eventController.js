const Event = require("../models/Event");

// Makes user search text safe to use inside a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createEvent = async (req, res) => {
  try {
    const { title, description, category, venue, city, date, image, ticketTypes } = req.body;

    const event = await Event.create({
      title,
      description,
      category,
      venue,
      city,
      date,
      image,
      ticketTypes,
      organizer: req.user._id,
    });

    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getEvents = async (req, res) => {
  try {
    const { search, category, city } = req.query;

    const filter = { status: "published", date: { $gte: new Date() } };

    if (category) filter.category = category;
    if (city) filter.city = new RegExp(escapeRegex(city), "i");
    if (search) filter.title = new RegExp(escapeRegex(search), "i");

    const events = await Event.find(filter)
      .populate("organizer", "name")
      .sort({ date: 1 });

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate("organizer", "name");

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json(event);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.user._id }).sort({ date: -1 });
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createEvent, getEvents, getEventById, getMyEvents };