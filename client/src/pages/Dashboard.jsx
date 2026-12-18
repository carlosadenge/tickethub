import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

function Dashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const { data } = await api.get("/events/mine");
        setEvents(data);
      } catch (err) {
        setError("Could not load your events. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  if (loading) {
    return <p className="text-gray-600">Loading your events...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  const stats = (event) => {
    const total = event.ticketTypes.reduce((sum, t) => sum + t.quantity, 0);
    const sold = event.ticketTypes.reduce((sum, t) => sum + t.sold, 0);
    const revenue = event.ticketTypes.reduce((sum, t) => sum + t.sold * t.price, 0);
    return { total, sold, revenue };
  };

  const overall = events.reduce(
    (acc, event) => {
      const { sold, revenue } = stats(event);
      return { sold: acc.sold + sold, revenue: acc.revenue + revenue };
    },
    { sold: 0, revenue: 0 }
  );

  const statusStyle = {
    published: "bg-green-100 text-green-700",
    draft: "bg-gray-200 text-gray-600",
    cancelled: "bg-red-100 text-red-700",
  };

  return (
        <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-gray-900">Organizer Dashboard</h1>
        <div className="flex gap-3">
          <Link
            to="/dashboard/scanners"
            className="rounded border border-indigo-600 px-4 py-2 font-medium text-indigo-600 hover:bg-indigo-50"
          >
            + Add scanner
          </Link>
          <Link
            to="/dashboard/events/new"
            className="rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
          >
            + Create event
          </Link>
        </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-600">Events</p>
          <p className="text-2xl font-bold text-gray-900">{events.length}</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-600">Tickets sold</p>
          <p className="text-2xl font-bold text-gray-900">{overall.sold}</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-600">Revenue</p>
          <p className="text-2xl font-bold text-gray-900">
            KES {overall.revenue.toLocaleString()}
          </p>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="mt-6 rounded-lg bg-white p-6 text-center shadow">
          <div className="text-5xl">🎤</div>
          <p className="mt-2 text-gray-600">You haven't created any events yet.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {events.map((event) => {
            const { total, sold, revenue } = stats(event);
            const percent = total > 0 ? Math.round((sold / total) * 100) : 0;
            const isPast = new Date(event.date) < new Date();

            return (
              <div key={event._id} className="rounded-lg bg-white p-5 shadow">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{event.title}</h2>
                    <p className="text-sm text-gray-600">
                      {new Date(event.date).toLocaleDateString("en-KE", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {event.venue}, {event.city}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {isPast && (
                      <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold uppercase text-gray-600">
                        Past
                      </span>
                    )}
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold uppercase ${statusStyle[event.status]}`}
                    >
                      {event.status}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-sm text-gray-700">
                    <span>
                      {sold} of {total} tickets sold ({percent}%)
                    </span>
                    <span className="font-semibold">
                      KES {revenue.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded bg-gray-200">
                    <div
                      className="h-full bg-indigo-600"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                  {event.ticketTypes.map((ticket) => (
                    <span key={ticket._id}>
                      {ticket.name}: {ticket.sold}/{ticket.quantity}
                    </span>
                  ))}
                </div>

                <Link
                  to={`/events/${event._id}`}
                  className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline"
                >
                  View public page
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Dashboard;