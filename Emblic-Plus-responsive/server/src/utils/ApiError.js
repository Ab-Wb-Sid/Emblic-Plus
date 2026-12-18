export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
export const badRequest = (m, e) => new ApiError(400, m, e);
export const unauthorized = (m = "Please log in") => new ApiError(401, m);
export const forbidden = (m = "Not allowed") => new ApiError(403, m);
export const notFound = (m = "Not found") => new ApiError(404, m);
export const conflict = (m) => new ApiError(409, m);
