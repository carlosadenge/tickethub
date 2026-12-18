import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

const emptyForm = { name: "", email: "", phone: "", password: "" };

function AddScanner() {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCreated(null);

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/scanners", form);
      setCreated(data);
      setForm(emptyForm);
    } catch (err) {
      setError(
        err.response?.data?.message || "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-indigo-600 focus:outline-none";
  const labelClass = "text-sm font-medium text-gray-700";

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold text-gray-900">Add a gate scanner</h1>
      <p className="mt-2 text-gray-600">
        Scanner accounts can only validate tickets for your events. Share the
        email and password with your gate staff, and they can log in on their
        phone and open <span className="font-medium">Scan tickets</span>.
      </p>

      {created && (
        <div className="mt-4 rounded bg-green-50 p-3 text-sm text-green-800">
          Scanner account created for <strong>{created.name}</strong> (
          {created.email}).
        </div>
      )}

      {error && (
        <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-4 space-y-4 rounded-lg bg-white p-5 shadow"
      >
        <div>
          <label className={labelClass}>Full name</label>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Email</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Phone</label>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="0712345678"
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Password</label>
          <input
            type="text"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            className={inputClass}
          />
          <p className="mt-1 text-xs text-gray-500">
            Shown as plain text so you can pass it on. At least 6 characters.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? "Creating..." : "Create scanner account"}
        </button>
      </form>

      <Link
        to="/dashboard"
        className="mt-4 inline-block text-sm text-gray-600 hover:underline"
      >
        Back to dashboard
      </Link>
    </div>
  );
}

export default AddScanner;