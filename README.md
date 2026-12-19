# TicketHub 🎟️

An event ticketing platform built for the Kenyan market. Organizers create events, buyers pay with **M-Pesa**, and every ticket is delivered as a unique **QR code** that gate staff scan to let people in.

**Live demo:** **Live demo:** [tickethub-inky.vercel.app](https://tickethub-inky.vercel.app/)

> The backend runs on a free plan that sleeps when idle, so the **first load can take up to a minute**. M-Pesa runs in Safaricom's **sandbox**, so no real money moves.

**Built by:** [Carlos Adenge](https://carlosadenge.github.io/)

## Features

**For buyers**
- Browse upcoming events and view details and ticket prices
- Pay with M-Pesa (STK Push) straight from the checkout page
- Live payment status: the page updates the moment the payment is confirmed
- "My Tickets" page with a QR code for every ticket

**For organizers**
- Create events with multiple ticket types (Regular, VIP and so on), each with its own price and quantity
- Dashboard showing tickets sold, revenue and sales progress per event
- Create gate-scanner accounts for event staff

**For gate staff**
- Scan ticket QR codes with the phone camera, or type a code by hand
- Instant "Entry allowed" or "Rejected" result
- A ticket can only be used once, and scanners can only validate tickets for their own organizer's events

## Tech stack

- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios, html5-qrcode
- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas with Mongoose
- **Payments:** Safaricom Daraja API (M-Pesa Express / STK Push)
- **Auth:** JSON Web Tokens, bcrypt password hashing

## How the payment flow works

1. The buyer picks tickets and enters their M-Pesa number.
2. The server calculates the total **from its own price data**, never from the browser, and saves a `pending` order.
3. The server sends an STK Push request to Safaricom, and the buyer enters their PIN on their phone.
4. Safaricom calls the server's secret-protected callback URL with the result.
5. On success, the order becomes `paid` and one ticket per seat is created, each with a unique random code.
6. The frontend polls the order status and shows the QR tickets as soon as they're ready.

## Security and reliability notes

- Passwords are hashed, and login uses expiring tokens
- Role-based access control (buyer, organizer, scanner) enforced on the server
- Ticket prices and availability are always checked on the server
- Overselling is prevented with an atomic stock update, so two buyers can't take the last ticket
- Repeated payment callbacks can't create duplicate tickets
- The M-Pesa callback URL is protected with a secret
- Ticket scanning marks a ticket as used in a single atomic step

## Project structure

```
tickethub/
├── client/              React frontend
│   └── src/
│       ├── components/  Navbar, ProtectedRoute
│       ├── context/     Login state (AuthContext)
│       └── pages/       Home, EventDetails, Checkout, OrderStatus,
│                        MyTickets, Dashboard, CreateEvent,
│                        AddScanner, Scanner, Login, Register
└── server/              Express API
    ├── config/          Database connection
    ├── controllers/     Request handling logic
    ├── middleware/      Authentication and role checks
    ├── models/          User, Event, Order, Ticket
    ├── routes/          API endpoints
    └── utils/           M-Pesa helper, ticket issuing
```

## Running it locally

**You will need:** Node.js, a free MongoDB Atlas database, a free Safaricom Daraja sandbox app, and [ngrok](https://ngrok.com) (Safaricom must reach your callback URL over the internet).

1. Clone the repository
   ```bash
   git clone https://github.com/carlosadenge/tickethub.git
   cd tickethub
   ```

2. Set up the backend
   ```bash
   cd server
   npm install
   cp .env.example .env
   ```
   Open `.env` and fill in your own values. Then start it:
   ```bash
   npm run dev
   ```

3. Set up the frontend, in a second terminal
   ```bash
   cd client
   npm install
   cp .env.example .env
   npm run dev
   ```

4. Start a tunnel for the M-Pesa callback, and put the address in `MPESA_CALLBACK_URL` in `server/.env`
   ```bash
   ngrok http 5000
   ```

The app runs at `http://localhost:5173` and the API at `http://localhost:5000`.

**Note:** The project uses the Daraja **sandbox**, so no real money moves. The sandbox doesn't always send payment callbacks, so you can simulate one by sending a POST request to the callback route with a test body.

## API overview

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/scanners` | Organizer |
| GET | `/api/events` | Public |
| GET | `/api/events/:id` | Public |
| GET | `/api/events/mine` | Organizer |
| POST | `/api/events` | Organizer |
| POST | `/api/orders/checkout` | Logged in |
| GET | `/api/orders/:id` | Order owner |
| POST | `/api/orders/mpesa-callback` | Safaricom (secret) |
| GET | `/api/tickets/my` | Logged in |
| POST | `/api/tickets/scan` | Organizer, Scanner |

## What I learned

- Integrating a real payment API with asynchronous callbacks
- Designing for reliability: duplicate callbacks, race conditions and refunds
- Role-based access control across frontend and backend
- Building a full-stack app from database to deployment

## Future improvements

- Event image uploads
- Edit and cancel events
- Free events and refunds
- Email or SMS ticket delivery
- Live M-Pesa (production) setup
