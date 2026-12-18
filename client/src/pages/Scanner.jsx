import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api";

function Scanner() {
  const scannerRef = useRef(null);
  const lockedRef = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [cameraError, setCameraError] = useState("");
  const [manualCode, setManualCode] = useState("");

  // Send a code to the backend and show the answer.
  // The lock stops the camera from sending the same ticket many times a second.
  const handleCode = async (code) => {
    const trimmed = String(code).trim();
    if (!trimmed || lockedRef.current) return;

    lockedRef.current = true;
    setChecking(true);

    try {
      const { data } = await api.post("/tickets/scan", { code: trimmed });
      setResult(data);
    } catch (err) {
      setResult(
        err.response?.data || {
          valid: false,
          message: "Could not reach the server. Try again.",
        }
      );
    } finally {
      setChecking(false);
    }
  };

  const startScanning = async () => {
    setCameraError("");

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => handleCode(decodedText),
        () => {} // called on every frame with no QR code, so we ignore it
      );

      setScanning(true);
    } catch (err) {
      scannerRef.current = null;
      setCameraError(
        "Could not start the camera. Allow camera access in your browser, or type the code below."
      );
    }
  };

  const stopScanning = async () => {
    const scanner = scannerRef.current;

    if (scanner) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch (err) {
        // The camera was already stopped
      }
      scannerRef.current = null;
    }

    setScanning(false);
  };

  // Turn the camera off when leaving the page
  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;
      if (scanner) {
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };
  }, []);

  const scanNext = () => {
    lockedRef.current = false;
    setResult(null);
    setManualCode("");
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    handleCode(manualCode);
  };

  const accepted = result?.valid === true;

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold text-gray-900">Scan tickets</h1>

      {result ? (
        <div
          className={`mt-6 rounded-lg p-6 text-center ${
            accepted ? "bg-green-100" : "bg-red-100"
          }`}
        >
          <div className="text-6xl">{accepted ? "✅" : "❌"}</div>
          <h2
            className={`mt-2 text-2xl font-bold ${
              accepted ? "text-green-800" : "text-red-800"
            }`}
          >
            {accepted ? "Entry allowed" : "Rejected"}
          </h2>
          <p className="mt-1 text-gray-800">{result.message}</p>

          {accepted && (
            <div className="mt-4 rounded bg-white p-3 text-left text-sm text-gray-800">
              <p>
                <span className="font-semibold">Event:</span> {result.event}
              </p>
              <p>
                <span className="font-semibold">Ticket:</span> {result.ticketType}
              </p>
              <p>
                <span className="font-semibold">Holder:</span> {result.holder}
              </p>
            </div>
          )}

          {!accepted && result.usedAt && (
            <p className="mt-2 text-sm text-gray-700">
              Used at{" "}
              {new Date(result.usedAt).toLocaleTimeString("en-KE", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              on{" "}
              {new Date(result.usedAt).toLocaleDateString("en-KE", {
                day: "numeric",
                month: "short",
              })}
            </p>
          )}

          <button
            onClick={scanNext}
            className="mt-5 w-full rounded bg-indigo-600 py-3 text-lg font-medium text-white hover:bg-indigo-700"
          >
            Scan next ticket
          </button>
        </div>
      ) : (
        <p className="mt-2 text-gray-600">
          {checking
            ? "Checking ticket..."
            : "Point the camera at the buyer's QR code."}
        </p>
      )}

      {/* The camera picture appears inside this box */}
      <div
        id="qr-reader"
        className={`mt-6 overflow-hidden rounded-lg ${result ? "hidden" : ""}`}
      />

      {cameraError && (
        <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">
          {cameraError}
        </p>
      )}

      {!result && (
        <div className="mt-4">
          {scanning ? (
            <button
              onClick={stopScanning}
              className="w-full rounded border border-gray-300 bg-white py-2 font-medium text-gray-800 hover:bg-gray-100"
            >
              Stop camera
            </button>
          ) : (
            <button
              onClick={startScanning}
              className="w-full rounded bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-700"
            >
              Start camera
            </button>
          )}
        </div>
      )}

      {!result && (
        <form
          onSubmit={handleManualSubmit}
          className="mt-6 rounded-lg bg-white p-4 shadow"
        >
          <label className="text-sm font-medium text-gray-700">
            Or type the ticket code
          </label>
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="3b241101-e2bb-4255-..."
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-indigo-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={checking || !manualCode.trim()}
            className="mt-3 w-full rounded bg-gray-800 py-2 font-medium text-white hover:bg-gray-900 disabled:opacity-50"
          >
            Check code
          </button>
        </form>
      )}
    </div>
  );
}

export default Scanner;