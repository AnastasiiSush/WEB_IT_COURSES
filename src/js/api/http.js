import axios from "axios";

/**
 * Base HTTP client for the local json-server.
 * Every request/response goes through this instance, so errors are normalised
 * in one place and the UI only deals with ApiError objects.
 */
export const API_BASE_URL = import.meta.env?.VITE_API_URL || "http://localhost:5174";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: { "Content-Type": "application/json" },
  // json-server expects repeated keys for arrays: ?category=web&category=qa
  paramsSerializer: { indexes: null },
});

const toApiError = (error) => {
  if (error.code === "ECONNABORTED") {
    return new ApiError("The server took too long to respond. Please try again.", 0);
  }
  if (!error.response) {
    return new ApiError("Cannot reach the API server. Make sure json-server is running on port 5174.", 0);
  }

  const { status } = error.response;
  if (status === 404) {
    return new ApiError("The requested item was not found.", status);
  }
  if (status >= 500) {
    return new ApiError(`Server error (${status}). Please try again later.`, status);
  }
  return new ApiError(`Request failed with status ${status}.`, status);
};

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(toApiError(error)),
);
