import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  timeout: 90_000, // a sleeping free-tier server can take about a minute to wake
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 from the login form means a wrong password, not an expired session.
    const isLoginRequest = error.config?.url === "/api/auth/login";

    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem("token");
      window.location.replace("/login?expired=1");
    }

    return Promise.reject(error);
  }
);

// Turns any failed request into one sentence for the user.
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error.response?.data;

  if (data?.errors?.length) {
    return data.errors.map((item) => item.message).join(". ");
  }
  if (data?.message) return data.message;
  if (error.request && !error.response) {
    return "Can't reach the server. Check your connection and try again.";
  }
  // Raised by our own code, for example by uploadImage().
  if (!error.isAxiosError && error.userMessage) return error.userMessage;

  return fallback;
}

export default api;
