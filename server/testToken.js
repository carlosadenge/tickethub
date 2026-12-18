require("dotenv").config();
const { getAccessToken, formatPhone } = require("./utils/mpesa");

getAccessToken()
  .then((token) => console.log("Token received:", token))
  .catch((err) =>
    console.error("Failed:", err.response ? err.response.data : err.message)
  );

console.log(formatPhone("0712345678"));
console.log(formatPhone("+254712345678"));
console.log(formatPhone("12345"));