import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

function Checkout() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // The tickets chosen on the previous page
  const items = location.state?.items;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [phone, setPhone] = useState(user?.phone || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadEvent = async () => {
      try {
        const { data } = await api.get(`/events/${id}`);
        setEvent(data);
      } catch (err) {
        setLoadError("Could not load this event. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id]);

  // No tickets chosen (for example, someone typed the address directly)
  if (!items || items.length === 0) {
    return <Navigate to={`/events/${id}`} replace />;
  }

  if (loading) {
    return <p className="text-gray-600">Loading...</p>;
  }

  if (loadError) {
    return (
      <div>
        <p className="text-red-600">{loadError}</p>
        <Link to="/" className="mt-2 inline-block text-indigo-600 hover:underline">
          Back to events
        </Link>
      </div>
    );
  }

  // Match each chosen item with its price, for display only
  const lines = items.map((item) => {
    const ticket = event.ticketTypes.find((t) => t.name === item.ticketType);
    const price = ticket ? ticket.price : 0;
    return { ...item, price, subtotal: price * item.quantity };
  });

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const { data } = await api.post("/orders/checkout", {
        eventId: id,
        items,
        phone,
      });

      navigate(`/orders/${data.order._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Something went wrong. Please try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>

      <div className="mt-6 rounded-lg bg-white p-5 shadow">
        <h2 className="text-xl font-semibold text-gray-900">{event.title}</h2>
        <p className="mt-1 text-sm text-gray-600">
          {new Date(event.date).toLocaleDateString("en-KE", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          })}{" "}
          · {event.venue}, {event.city}
        </p>

        <div className="mt-4 divide-y divide-gray-100">
          {lines.map((line) => (
            <div key={line.ticketType} className="flex justify-between py-2">
              <span className="text-gray-700">
                {line.quantity} × {line.ticketType}
              </span>
              <span className="font-medium text-gray-900">
                KES {line.subtotal.toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-2 flex justify-between border-t border-gray-200 pt-3">
          <span className="font-semibold text-gray-900">Total</span>
          <span className="text-xl font-bold text-gray-900">
            KES {total.toLocaleString()}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 rounded-lg bg-white p-5 shadow">
        <h2 className="text-xl font-semibold text-gray-900">Pay with M-Pesa</h2>
        <p className="mt-1 text-sm text-gray-600">
          We'll send a payment request to this number. Enter your M-Pesa PIN on
          your phone to complete the purchase.
        </p>

        {error && (
          <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}

        <label className="mt-4 block text-sm font-medium text-gray-700">
          M-Pesa phone number
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0712345678"
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-indigo-600 focus:outline-none"
        />

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 w-full rounded bg-green-600 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-60"
        >
          {submitting ? "Sending payment request..." : `Pay KES ${total.toLocaleString()}`}
        </button>

        <Link
          to={`/events/${id}`}
          className="mt-3 block text-center text-sm text-gray-600 hover:underline"
        >
          Change tickets
        </Link>
      </form>
    </div>
  );
}

export default Checkout;