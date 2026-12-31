import { ErrorRequestHandler } from "express";
import { HTTP_STATUS_CODES } from "../app.constants.js";
import { Failure } from "../models/result.js";

const isResultFailure = (value: unknown): value is Failure<unknown> =>
  typeof value === "object" &&
  value !== null &&
  "success" in value &&
  value.success === false &&
  "error" in value;

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next
): void => {
  const isResult = isResultFailure(error);
  const err = isResult ? error.error : error;

  if (isResult) {
    req.log.error({ err }, "Unhandled Result failure");
  } else {
    req.log.error({ err }, "Unhandled Error");
  }

  if (res.headersSent) {
    next(error);
    return;
  }

  res.status(HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  res.render("common/errors/500.njk");
};
