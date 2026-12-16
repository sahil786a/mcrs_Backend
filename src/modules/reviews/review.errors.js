export class ReviewValidationError extends Error {
  constructor({ code, message, statusCode = 400, details = [] }) {
    super(message);
    this.name = 'ReviewValidationError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}