import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";

const POLL_MS = 3000;
const MAX_TRIES = 40; // about 2 minutes

function OrderStatus() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer;
    let tries = 0;

    const check = async () => {
      try {
        const { data } = await api.get(`/orders/${id}`);
        if (cancelled) return;
        setOrder(data);

        if (data.status === "paid" && data.ticketsIssued) {
          const res = await api.get(`/tickets/my?order=${id}`);
          if (!cancelled) setTickets(res.data);
          return;
        }

        // Stop polling when the result is final
        if (data.status === "failed") return;
        if (data.status === "paid" && data.failureReason) return;
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 404) {
          setError("Order not found.");
          return;
        }
        // Any other problem (like a network hiccup): keep trying
      }

      tries += 1;
      if (tries >= MAX_TRIES) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(check, POLL_MS);
    };

    check();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, attempt]);

  const checkAgain = () => {
    setTimedOut(false);
    setAttempt((n) => n + 1);
  };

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

  if (!order) {
    return <p className="text-gray-600">Loading your order...</p>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      {/* Waiting for payment */}
      {order.status === "pending" && (
        <div className="rounded-lg bg-white p-6 text-center shadow">
          <div className="text-5xl">📱</div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            Check your phone
          </h1>
          <p className="mt-2 text-gray-600">
            We sent an M-Pesa request for{" "}
            <span className="font-semibold">
              KES {order.totalAmount.toLocaleString()}
            </span>{" "}
            to <span className="font-semibold">{order.phone}</span>. Enter your
            M-Pesa PIN to complete the payment.
          </p>

          {timedOut ? (
            <div className="mt-4">
              <p className="text-sm text-orange-600">
                Still waiting for confirmation. If you already paid, it may just
                be slow.
              </p>
              <button
                onClick={checkAgain}
                className="mt-3 rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
              >
                Check again
              </button>
            </div>
          ) : (
            <p className="mt-4 animate-pulse text-sm text-gray-500">
              Waiting for payment confirmation...
            </p>
          )}
        </div>
      )}

      {/* Payment failed or was cancelled */}
      {order.status === "failed" && (
        <div className="rounded-lg bg-white p-6 text-center shadow">
          <div className="text-5xl">❌</div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            Payment not completed
          </h1>
          <p className="mt-2 text-gray-600">
            {order.failureReason || "The payment did not go through."}
          </p>
          <Link
            to={`/events/${order.event}`}
            className="mt-4 inline-block rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
          >
            Try again
          </Link>
        </div>
      )}

      {/* Paid, but the tickets sold out in the meantime */}
      {order.status === "paid" && !order.ticketsIssued && order.failureReason && (
        <div className="rounded-lg bg-white p-6 text-center shadow">
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            We could not issue your tickets
          </h1>
          <p className="mt-2 text-gray-600">
            Your payment went through, but the tickets sold out before we could
            reserve them. Please contact support with your M-Pesa code{" "}
            <span className="font-semibold">{order.mpesaReceipt}</span> for a
            refund.
          </p>
        </div>
      )}

      {/* Paid, tickets are being created */}
      {order.status === "paid" &&
        !order.ticketsIssued &&
        !order.failureReason && (
          <div className="rounded-lg bg-white p-6 text-center shadow">
            <div className="text-5xl">✅</div>
            <h1 className="mt-3 text-2xl font-bold text-gray-900">
              Payment received
            </h1>
            <p className="mt-2 animate-pulse text-gray-600">
              Preparing your tickets...
            </p>
          </div>
        )}

      {/* Success: show the tickets */}
      {order.status === "paid" && order.ticketsIssued && (
        <div>
          <div className="rounded-lg bg-green-50 p-5 text-center">
            <div className="text-5xl">🎉</div>
            <h1 className="mt-2 text-2xl font-bold text-gray-900">
              Payment successful!
            </h1>
            <p className="mt-1 text-gray-700">
              M-Pesa code:{" "}
              <span className="font-semibold">{order.mpesaReceipt}</span>
            </p>
          </div>

          <div className="mt-6 space-y-6">
            {tickets.map((ticket) => (
              <div
                key={ticket._id}
                className="flex flex-col items-center gap-4 rounded-lg bg-white p-5 shadow sm:flex-row"
              >
                <img
                  src={ticket.qrCode}
                  alt="Ticket QR code"
                  className="h-40 w-40"
                />
                <div className="text-center sm:text-left">
                  <p className="text-xs font-semibold uppercase text-indigo-600">
                    {ticket.ticketType}
                  </p>
                  <h2 className="text-lg font-bold text-gray-900">
                    {ticket.event.title}
                  </h2>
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
                  <p className="mt-2 text-xs text-gray-400">
                    Show this QR code at the gate
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderStatus;