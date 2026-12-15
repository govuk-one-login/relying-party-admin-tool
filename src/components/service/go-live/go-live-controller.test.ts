import { getServiceByServiceId } from "../../../datastores/services-data-store.js";
import {
  mockResponse,
  RequestBuilder,
} from "../../../utils/test-utils/builders.js";
import { goLiveGet } from "./go-live-controller.js";

vi.mock(import("../../../datastores/services-data-store.js"), () => {
  return {
    getServiceByServiceId: vi.fn(),
  };
});

describe("go live controller tests", () => {
  const serviceId = "123";
  const basePath = `/services/${serviceId}`;
  const testPath = `${basePath}/go-live`;
  const testService = {
    serviceId,
    name: "Test Service",
  };

  it("renders the integration and production clients", async () => {
    // arrange
    vi.mocked(getServiceByServiceId).mockResolvedValue(testService);
    const req = new RequestBuilder()
      .withPath(testPath)
      .withParams({ serviceId })
      .build();
    const res = mockResponse();
    const next = vi.fn();

    // act
    await goLiveGet()(req, res, next);

    console.log();

    expect(res.render).toHaveBeenCalledWith("service/go-live/index.njk", {
      serviceId,
      sideNavItems: [
        {
          active: false,
          text: "Clients",
          href: basePath,
        },
        {
          active: true,
          text: "Go live",
          href: testPath,
        },
        {
          active: false,
          text: "Team members",
          href: basePath + "/team-members",
        },
      ],
      serviceName: testService.name,
    });
  });
});
