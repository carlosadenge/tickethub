const mongoose = require("mongoose");

const ticketTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Ticket type name is required"],
    trim: true,
  },
  price: {
    type: Number,
    required: [true, "Ticket price is required"],
    min: 0,
  },
  quantity: {
    type: Number,
    required: [true, "Ticket quantity is required"],
    min: 1,
  },
  sold: {
    type: Number,
    default: 0,
  },
});

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
    },
    category: {
      type: String,
      enum: ["music", "sports", "business", "arts", "food", "movie night", "singles hangout", "fun day", "other"],
      default: "other",
    },
    venue: {
      type: String,
      required: [true, "Venue is required"],
      trim: true,
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    image: {
      type: String,
      default: "",
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ticketTypes: {
      type: [ticketTypeSchema],
      validate: [
        (value) => value.length > 0,
        "At least one ticket type is required",
      ],
    },
    status: {
      type: String,
      enum: ["draft", "published", "cancelled"],
      default: "published",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);