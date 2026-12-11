/**
 * Error thrown by the service layer. `status` mirrors an HTTP status so the
 * UI can tell a 404 ("not found") from a 500 ("something broke"), and
 * `fieldErrors` maps a form field to its message for server-side validation.
 */
export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status = 400, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}
