import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

const CATEGORIES = ["music", "sports", "business", "arts", "food", "other"];

const emptyTicket = { name: "", price: "", quantity: "" };

// Current date and time in the format the date input expects
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

function CreateEvent() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "music",
    venue: "",
    city: "",
    date: "",
  });
  const [ticketTypes, setTicketTypes] = useState([{ ...emptyTicket }]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleTicketChange = (index, field, value) => {
    setTicketTypes(
      ticketTypes.map((ticket, i) =>
        i === index ? { ...ticket, [field]: value } : ticket
      )
    );
  };

  const addTicketType = () => {
    setTicketTypes([...ticketTypes, { ...emptyTicket }]);
  };

  const removeTicketType = (index) => {
    setTicketTypes(ticketTypes.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (new Date(form.date) <= new Date()) {
      setError("The event date must be in the future");
      return;
    }

    const names = ticketTypes.map((t) => t.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) {
      setError("Each ticket type needs a different name");
      return;
    }

    for (const ticket of ticketTypes) {
      const price = Number(ticket.price);
      const quantity = Number(ticket.quantity);

      if (!Number.isInteger(price) || price < 1) {
        setError("Ticket prices must be whole numbers of at least KES 1");
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        setError("Ticket quantities must be whole numbers of at least 1");
        return;
      }
    }

    setSubmitting(true);
    try {
      await api.post("/events", {
        ...form,
        // Convert to a full date so Kenyan local time is kept exactly
        date: new Date(form.date).toISOString(),
        ticketTypes: ticketTypes.map((ticket) => ({
          name: ticket.name.trim(),
          price: Number(ticket.price),
          quantity: Number(ticket.quantity),
        })),
      });

      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Something went wrong. Please try again."
      );
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-indigo-600 focus:outline-none";
  const labelClass = "text-sm font-medium text-gray-700";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold text-gray-900">Create an event</h1>

      {error && (
        <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <div className="space-y-4 rounded-lg bg-white p-5 shadow">
          <h2 className="text-xl font-semibold text-gray-900">Event details</h2>

          <div>
            <label className={labelClass}>Title</label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              required
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className={inputClass}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Date and time</label>
              <input
                type="datetime-local"
                name="date"
                value={form.date}
                onChange={handleChange}
                min={nowLocal()}
                required
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Venue</label>
              <input
                type="text"
                name="venue"
                value={form.venue}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>City</label>
              <input
                type="text"
                name="city"
                value={form.city}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-lg bg-white p-5 shadow">
          <h2 className="text-xl font-semibold text-gray-900">Ticket types</h2>

          {ticketTypes.map((ticket, index) => (
            <div
              key={index}
              className="grid items-end gap-3 border-b border-gray-100 pb-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <label className={labelClass}>Name</label>
                <input
                  type="text"
                  value={ticket.name}
                  onChange={(e) => handleTicketChange(index, "name", e.target.value)}
                  placeholder="Regular, VIP..."
                  required
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-3">
                <label className={labelClass}>Price (KES)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={ticket.price}
                  onChange={(e) => handleTicketChange(index, "price", e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-3">
                <label className={labelClass}>Quantity</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={ticket.quantity}
                  onChange={(e) =>
                    handleTicketChange(index, "quantity", e.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-1">
                {ticketTypes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTicketType(index)}
                    className="w-full rounded border border-red-300 py-2 text-red-600 hover:bg-red-50"
                    title="Remove this ticket type"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addTicketType}
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            + Add another ticket type
          </button>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-indigo-600 px-6 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create event"}
          </button>
          <Link to="/dashboard" className="text-gray-600 hover:underline">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default CreateEvent;