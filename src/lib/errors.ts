// Errors that are safe to show to users. Anything else is logged and shown as a generic message.

export class AppError extends Error {
  readonly code: string;
  constructor(message: string, code = "APP_ERROR") {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "شما به این بخش دسترسی ندارید.") {
    super(message, "FORBIDDEN");
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = "برای ادامه ابتدا وارد حساب کاربری شوید.") {
    super(message, "UNAUTHENTICATED");
  }
}
