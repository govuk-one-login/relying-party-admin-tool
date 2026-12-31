import type { NextFunction, Request, Response } from "express";
import { ValidationFunction } from "../types.js";
import { renderBadRequest } from "../utils/validation.js";
import type { FieldValidationResult } from "../utils/types.js";

type RequestValidator = {
  validate(req: Request): Promise<FieldValidationResult>;
};

export const validateFieldsMiddleware = (
  template: string,
  validator: RequestValidator,
  postValidationLocals?: (req: Request) => Record<string, unknown>
): ValidationFunction => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const result = await validator.validate(req);

    const locals =
      typeof postValidationLocals !== "undefined"
        ? postValidationLocals(req)
        : undefined;

    if (!result.isValid) {
      req.log.warn(`Validation failed: ${result.errors}`);
      return renderBadRequest(res, req, template, result.errors, locals);
    }
    next();
  };
};
