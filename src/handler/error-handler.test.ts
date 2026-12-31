import { NextFunction, Request, Response } from "express";
import { errorHandler } from "./error-handler.js";
import { Result } from "../models/result.js";

describe("error-handler", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      log: {
        error: vi.fn(),
      },
    } as unknown as Partial<Request>;
    res = {
      headersSent: false,
      render: vi.fn(),
      status: vi.fn(),
    };
    next = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("errorHandler", () => {
    it("should log the error and render the 500 page", () => {
      const error = new Error("something broke");

      errorHandler(error, req as Request, res as Response, next);

      expect((req as any).log.error).toHaveBeenCalledWith(
        { err: error },
        "Unhandled Error"
      );
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.render).toHaveBeenCalledWith("common/errors/500.njk");
      expect(next).not.toHaveBeenCalled();
    });

    it("should unwrap the error from a Result failure", () => {
      const error = new Error("datastore failed");

      errorHandler(
        Result.failure(error),
        req as Request,
        res as Response,
        next
      );

      expect((req as any).log.error).toHaveBeenCalledWith(
        { err: error },
        "Unhandled Result failure"
      );
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.render).toHaveBeenCalledWith("common/errors/500.njk");
      expect(next).not.toHaveBeenCalled();
    });

    it("should unwrap a Result failure whose error is not an Error", () => {
      const httpFailure = {
        statusCode: 502,
        responseText: "bad gateway",
        responseHeaders: new Headers(),
      };

      errorHandler(
        Result.failure(httpFailure),
        req as Request,
        res as Response,
        next
      );

      expect((req as any).log.error).toHaveBeenCalledWith(
        { err: httpFailure },
        "Unhandled Result failure"
      );
      expect(res.render).toHaveBeenCalledWith("common/errors/500.njk");
    });

    it("should render the 500 page when a non-Error value is passed", () => {
      errorHandler("a string", req as Request, res as Response, next);

      expect((req as any).log.error).toHaveBeenCalledWith(
        { err: "a string" },
        "Unhandled Error"
      );
      expect(res.render).toHaveBeenCalledWith("common/errors/500.njk");
    });

    it("should not treat a Result success as a failure", () => {
      const success = Result.success("value");

      errorHandler(success, req as Request, res as Response, next);

      expect((req as any).log.error).toHaveBeenCalledWith(
        { err: success },
        "Unhandled Error"
      );
      expect(res.render).toHaveBeenCalledWith("common/errors/500.njk");
    });

    it("should pass the original error to next when headers already sent", () => {
      res.headersSent = true;
      const error = new Error("too late");

      errorHandler(error, req as Request, res as Response, next);

      expect((req as any).log.error).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith(error);
      expect(res.status).not.toHaveBeenCalled();
      expect(res.render).not.toHaveBeenCalled();
    });

    it("should pass the Result failure itself to next when headers already sent", () => {
      res.headersSent = true;
      const error = new Error("too late");
      const failure = Result.failure(error);

      errorHandler(failure, req as Request, res as Response, next);

      expect((req as any).log.error).toHaveBeenCalledWith(
        { err: error },
        "Unhandled Result failure"
      );
      expect(next).toHaveBeenCalledWith(failure);
      expect(res.render).not.toHaveBeenCalled();
    });
  });
});
