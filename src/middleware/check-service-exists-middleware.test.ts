import { Response } from "express";
import { PATH_NAMES } from "../app.constants.js";
import { getServiceByServiceId } from "../datastores/services-data-store.js";
import { RequestBuilder } from "../utils/test-utils/builders.js";
import { serviceExistsMiddleware } from "./check-service-exists-middleware.js";

vi.mock(import("../datastores/services-data-store.js"), () => {
  return {
    getServiceByServiceId: vi.fn(),
  };
});

describe("check service exists middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls next() if the service exists", async () => {
    // arrange
    const serviceId = "1234";
    vi.mocked(getServiceByServiceId).mockResolvedValue({
      serviceId,
      name: "test-service",
    });

    const req = new RequestBuilder().build();
    req.params = {
      serviceId,
    };
    const res = {} as Response;
    const next = vi.fn();
    //act
    await serviceExistsMiddleware(req, res, next);

    //assert
    expect(next).toHaveBeenCalledWith();
  });

  it("returns a 404 and renders a not found template if the service does not exist", async () => {
    // arrange
    const serviceId = "1234";
    vi.mocked(getServiceByServiceId).mockResolvedValue(undefined);

    const req = new RequestBuilder().build();
    req.params = {
      serviceId,
    };

    const res = {
      status: vi.fn(),
      render: vi.fn(),
    } as unknown as Response;
    const next = vi.fn();
    //act
    await serviceExistsMiddleware(req, res, next);

    //assert
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.render).toHaveBeenCalledWith("common/errors/403.njk");
  });

  it("redirects to the 500 page and logs if looking up the service fails", async () => {
    // arrange
    const serviceId = "1234";
    const error = new Error("database down");
    vi.mocked(getServiceByServiceId).mockRejectedValue(error);

    const req = new RequestBuilder().build();
    req.params = {
      serviceId,
    };

    const res = {
      status: vi.fn(),
      render: vi.fn(),
      redirect: vi.fn(),
    } as unknown as Response;
    const next = vi.fn();
    //act
    await serviceExistsMiddleware(req, res, next);

    //assert
    expect(res.redirect).toHaveBeenCalledWith(PATH_NAMES["500_ERROR"]);
    expect(req.log.error).toHaveBeenCalledWith(
      { err: error, serviceId },
      "Failed to check whether the service exists"
    );
    expect(res.render).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it("returns a 404 and renders a not found template if the serviceId is not a string", async () => {
    // arrange
    const serviceId = "1234";
    vi.mocked(getServiceByServiceId).mockResolvedValue({
      serviceId,
      name: "test-service",
    });

    const req = new RequestBuilder().build();
    req.params = {
      serviceId: ["1", "2"],
    };

    const res = {
      status: vi.fn(),
      render: vi.fn(),
    } as unknown as Response;
    const next = vi.fn();
    //act
    await serviceExistsMiddleware(req, res, next);

    //assert
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.render).toHaveBeenCalledWith("common/errors/403.njk");
  });
});
