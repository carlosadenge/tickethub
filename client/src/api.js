import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Before every request, add the login token if the user is logged in
api.interceptors.request.use((config) => {
  try {
    const saved = localStorage.getItem("user");
    if (saved) {
      const { token } = JSON.parse(saved);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch (error) {
    // If the saved data is damaged, just send the request without a token
  }
  return config;
});

export default api;