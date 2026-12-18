import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const MAX_PER_TYPE = 10;

function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    const loadEvent = async () => {
      try {
        const { data } = await api.get(`/events/${id}`);
        setEvent(data);
      } catch (err) {
        if (err.response?.status === 404) {
          setError("Event not found.");
        } else {
          setError("Could not load this event. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id]);

  if (loading) {
    return <p className="text-gray-600">Loading event...</p>;
  }

  if (error) {
    return (
      <div>
        <p className="text-red-600">{error}</p>
        <Link to="/" className="mt-2 inline-block text-indigo-600 hover:underline">
          Back to events
        </Link>
      </div>
    );
  }

  const eventDate = new Date(event.date);
  const canBuy = event.status === "published" && eventDate > new Date();

  const changeQuantity = (ticket, change) => {
    const available = ticket.quantity - ticket.sold;
    const max = Math.min(MAX_PER_TYPE, available);
    const current = quantities[ticket.name] || 0;
    const next = Math.min(max, Math.max(0, current + change));

    setQuantities({ ...quantities, [ticket.name]: next });
  };

  const totalTickets = event.ticketTypes.reduce(
    (sum, ticket) => sum + (quantities[ticket.name] || 0),
    0
  );

  const totalPrice = event.ticketTypes.reduce(
    (sum, ticket) => sum + ticket.price * (quantities[ticket.name] || 0),
    0
  );

  const handleContinue = () => {
    if (!user) {
      navigate("/login");
      return;
    }

    const items = event.ticketTypes
      .filter((ticket) => (quantities[ticket.name] || 0) > 0)
      .map((ticket) => ({
        ticketType: ticket.name,
        quantity: quantities[ticket.name],
      }));

    navigate(`/events/${id}/checkout`, { state: { items } });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="flex h-56 items-center justify-center rounded-lg bg-indigo-100 text-6xl">
          🎟️
        </div>

        <span className="mt-4 inline-block text-xs font-semibold uppercase text-indigo-600">
          {event.category}
        </span>
        <h1 className="mt-1 text-3xl font-bold text-gray-900">{event.title}</h1>

        <div className="mt-4 space-y-1 text-gray-700">
          <p>
            📅{" "}
            {eventDate.toLocaleDateString("en-KE", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            at{" "}
            {eventDate.toLocaleTimeString("en-KE", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
          <p>
            📍 {event.venue}, {event.city}
          </p>
          {event.organizer?.name && <p>🎤 Organized by {event.organizer.name}</p>}
        </div>

        <h2 className="mt-6 text-xl font-semibold text-gray-900">About this event</h2>
        <p className="mt-2 whitespace-pre-line text-gray-700">{event.description}</p>
      </div>

      <div className="h-fit rounded-lg bg-white p-5 shadow">
        <h2 className="text-xl font-semibold text-gray-900">Tickets</h2>

        {!canBuy && (
          <p className="mt-3 rounded bg-yellow-50 p-3 text-sm text-yellow-800">
            Tickets are not available for this event.
          </p>
        )}

        <div className="mt-4 space-y-4">
          {event.ticketTypes.map((ticket) => {
            const available = ticket.quantity - ticket.sold;
            const soldOut = available <= 0;
            const quantity = quantities[ticket.name] || 0;

            return (
              <div
                key={ticket._id}
                className="flex items-center justify-between border-b border-gray-100 pb-4"
              >
                <div>
                  <p className="font-medium text-gray-900">{ticket.name}</p>
                  <p className="text-sm text-gray-600">
                    KES {ticket.price.toLocaleString()}
                  </p>
                  {soldOut ? (
                    <p className="text-xs font-semibold text-red-600">Sold out</p>
                  ) : (
                    available <= 10 && (
                      <p className="text-xs text-orange-600">
                        Only {available} left
                      </p>
                    )
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => changeQuantity(ticket, -1)}
                    disabled={!canBuy || soldOut || quantity === 0}
                    className="h-8 w-8 rounded border border-gray-300 text-lg hover:bg-gray-100 disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-medium">{quantity}</span>
                  <button
                    onClick={() => changeQuantity(ticket, 1)}
                    disabled={!canBuy || soldOut}
                    className="h-8 w-8 rounded border border-gray-300 text-lg hover:bg-gray-100 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-gray-700">
            Total ({totalTickets} {totalTickets === 1 ? "ticket" : "tickets"})
          </span>
          <span className="text-xl font-bold text-gray-900">
            KES {totalPrice.toLocaleString()}
          </span>
        </div>

        <button
          onClick={handleContinue}
          disabled={!canBuy || totalTickets === 0}
          className="mt-4 w-full rounded bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {user ? "Continue to payment" : "Log in to buy"}
        </button>
      </div>
    </div>
  );
}

export default EventDetails;