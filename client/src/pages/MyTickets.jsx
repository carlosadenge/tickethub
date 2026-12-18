import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTickets = async () => {
      try {
        const { data } = await api.get("/tickets/my");
        setTickets(data);
      } catch (err) {
        setError("Could not load your tickets. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadTickets();
  }, []);

  if (loading) {
    return <p className="text-gray-600">Loading your tickets...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">My Tickets</h1>

      {tickets.length === 0 ? (
        <div className="mt-6 rounded-lg bg-white p-6 text-center shadow">
          <div className="text-5xl">🎟️</div>
          <p className="mt-2 text-gray-600">You don't have any tickets yet.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
          >
            Browse events
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {tickets.map((ticket) => {
            const used = ticket.status === "used";

            return (
              <div
                key={ticket._id}
                className={`flex items-center gap-4 rounded-lg bg-white p-4 shadow ${
                  used ? "opacity-60" : ""
                }`}
              >
                <img
                  src={ticket.qrCode}
                  alt="Ticket QR code"
                  className={`h-32 w-32 ${used ? "grayscale" : ""}`}
                />

                <div>
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase ${
                      used
                        ? "bg-gray-200 text-gray-600"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {used ? "Used" : "Valid"}
                  </span>

                  <p className="mt-1 text-xs font-semibold uppercase text-indigo-600">
                    {ticket.ticketType}
                  </p>
                  <h2 className="font-bold text-gray-900">{ticket.event.title}</h2>
                  <p className="text-sm text-gray-600">
                    {new Date(ticket.event.date).toLocaleDateString("en-KE", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-sm text-gray-600">
                    {ticket.event.venue}, {ticket.event.city}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyTickets;