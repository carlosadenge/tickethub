import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const { data } = await api.get("/events");
        setEvents(data);
      } catch (err) {
        setError("Could not load events. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const lowestPrice = (event) =>
    Math.min(...event.ticketTypes.map((ticket) => ticket.price));

  if (loading) {
    return <p className="text-gray-600">Loading events...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Upcoming Events</h1>

      {events.length === 0 ? (
        <p className="mt-4 text-gray-600">No upcoming events yet.</p>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
                        <Link
              key={event._id}
              to={`/events/${event._id}`}
              className="block overflow-hidden rounded-lg bg-white shadow transition hover:shadow-lg"
            >
              <div className="flex h-40 items-center justify-center bg-indigo-100 text-4xl">
                🎟️
              </div>

              <div className="p-4">
                <span className="text-xs font-semibold uppercase text-indigo-600">
                  {event.category}
                </span>
                <h2 className="mt-1 text-lg font-bold text-gray-900">
                  {event.title}
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                  {formatDate(event.date)}
                </p>
                <p className="text-sm text-gray-600">
                  {event.venue}, {event.city}
                </p>
                <p className="mt-3 font-semibold text-gray-900">
                  From KES {lowestPrice(event).toLocaleString()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;