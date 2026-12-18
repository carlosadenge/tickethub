const axios = require("axios");

// Step 1: ask Safaricom for an access token
const getAccessToken = async () => {
  const credentials = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString("base64");

  const response = await axios.get(
    `${process.env.MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${credentials}` } }
  );

  return response.data.access_token;
};

// Safaricom wants the time as YYYYMMDDHHmmss, in Kenya time (UTC+3)
const getTimestamp = () => {
  const kenyaTime = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return kenyaTime.toISOString().replace(/[-T:.Z]/g, "").slice(0, 14);
};

// Turns 0712345678, 712345678 or +254712345678 into 254712345678
const formatPhone = (phone) => {
  let digits = String(phone).replace(/\D/g, "");

  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  else if (digits.length === 9) digits = "254" + digits;

  return /^254\d{9}$/.test(digits) ? digits : null;
};

// Step 2: send the payment prompt to the buyer's phone
const stkPush = async ({ phone, amount, accountReference, description }) => {
  const token = await getAccessToken();
  const timestamp = getTimestamp();

  const password = Buffer.from(
    `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
  ).toString("base64");

  const response = await axios.post(
    `${process.env.MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`,
    {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.round(amount),
      PartyA: phone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: accountReference,
      TransactionDesc: description,
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );

  return response.data;
};

module.exports = { getAccessToken, stkPush, formatPhone };