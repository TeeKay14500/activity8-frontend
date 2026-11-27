import { API_BASE_URL } from "./config.js";

async function request(path, method = "GET", body) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, options);
  } catch (error) {
    throw new Error("Cannot reach the server. Check your connection and try again. A sleeping free service can take up to a minute to start.");
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The server sent an unexpected response.");
  }

  // fetch does not reject on HTTP 400 or 500, so check response.ok ourselves.
  if (!response.ok) {
    throw new Error(data.message || "The request failed.");
  }
  return data;
}

export const recordService = {
  list: () => request("/api/records"),
  get: (id) => request(`/api/records/${id}`),
  create: (record) => request("/api/records", "POST", record),
  update: (id, record) => request(`/api/records/${id}`, "PUT", record),
  remove: (id) => request(`/api/records/${id}`, "DELETE"),
};
