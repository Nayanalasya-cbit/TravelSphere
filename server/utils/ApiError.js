// An error whose message is safe to show to the client.
class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors; // optional: [{ field, message }]
  }
}

module.exports = ApiError;
