import {
  buildAuthorizationUrlWithPAR,
  calculatePKCECodeChallenge,
  Configuration,
} from "openid-client";
import { getOidcConfig } from "../oidc/oidc-client.js";
import { Result } from "../models/result.js";
import { mockResponse, RequestBuilder } from "../utils/test-utils/builders.js";
import { checkAuthMiddleware } from "./check-auth-middleware.js";
import { PATH_NAMES } from "../app.constants.js";

vi.mock(import("./../oidc/oidc-client.js"), () => ({
  getOidcConfig: vi.fn(),
}));

vi.mock(import("openid-client"), async (importOriginal) => ({
  ...(await importOriginal()),
  buildAuthorizationUrlWithPAR: vi.fn(),
  calculatePKCECodeChallenge: vi.fn(),
}));

describe("check auth middleware tests", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  const exampleIssuer = "https://oidc.example.com";
  const authorizeEndpoint = `${exampleIssuer}/authorize`;
  const parEndpoint = `${exampleIssuer}/par`;
  const mockRedirect = `${authorizeEndpoint}?request_uri=abdfhebwdbfhfhw`;
  const testClientId = "test-client-id";
  const config = new Configuration(
    {
      issuer: exampleIssuer,
      authorization_endpoint: authorizeEndpoint,
      pushed_authorization_request_endpoint: parEndpoint,
    },
    testClientId
  );
  const fixedCodeChallenge = "code-challenge";

  it("calls next if the user is authenticated and has a userId on their session", async () => {
    // arrange
    const req = new RequestBuilder()
      .withSession({ isAuthenticated: true, userId: "user123" })
      .build();
    const res = mockResponse();
    const next = vi.fn();

    // act
    await checkAuthMiddleware(req, res, next);

    //assert
    expect(next).toHaveBeenCalled();
    expect(getOidcConfig).not.toHaveBeenCalled();
    expect(buildAuthorizationUrlWithPAR).not.toHaveBeenCalled();
  });

  it.each([
    {
      isAuthenticated: false,
      userId: "user123",
    },
    {
      userId: "user123",
    },
    {
      isAuthenticated: true,
      userId: "",
    },
    {
      isAuthenticated: true,
    },
    {
      isAuthenticated: false,
    },
    {},
  ])(
    "redirects the user to the authorization server if unauthenticated",
    async (sessionData) => {
      // arrange
      vi.mocked(getOidcConfig).mockResolvedValue(Result.success(config));
      vi.mocked(buildAuthorizationUrlWithPAR).mockResolvedValue(
        new URL(mockRedirect)
      );
      vi.mocked(calculatePKCECodeChallenge).mockResolvedValue(
        fixedCodeChallenge
      );
      const req = new RequestBuilder().withSession(sessionData).build();
      const res = mockResponse();
      const next = vi.fn();

      // act
      await checkAuthMiddleware(req, res, next);

      // assert
      expect(res.redirect).toHaveBeenCalledWith(mockRedirect);
      expect(req.session.codeVerifier).toBeDefined();
      expect(req.session.state).toBeDefined();
      expect(req.session.nonce).toBeDefined();
      expect(buildAuthorizationUrlWithPAR).toHaveBeenCalledWith(config, {
        redirect_uri: "http://localhost:6001/callback",
        scope: "openid email",
        state: req.session.state,
        nonce: req.session.nonce,
        code_challenge: fixedCodeChallenge,
        code_challenge_method: "S256",
      });
      expect(
        vi.mocked(buildAuthorizationUrlWithPAR).mock.calls[0][1]
      ).not.toHaveProperty("request");
    }
  );

  it("sends the user to the 500 error page if it fails to fetch the OIDC config", async () => {
    // arrange
    vi.mocked(getOidcConfig).mockResolvedValue(
      Result.failure(new Error("Error getting oidc config"))
    );
    const req = new RequestBuilder().withSession({}).build();
    const res = mockResponse();
    const next = vi.fn();

    // act
    await checkAuthMiddleware(req, res, next);

    // assert
    expect(res.redirect).toHaveBeenCalledWith(PATH_NAMES["500_ERROR"]);
    expect(buildAuthorizationUrlWithPAR).not.toHaveBeenCalled();
    expect(req.session.codeVerifier).toBeUndefined();
    expect(req.session.state).toBeUndefined();
    expect(req.session.nonce).toBeUndefined();
  });

  it("sends the user to the 500 error page if it fails to get the ", async () => {
    // arrange
    vi.mocked(getOidcConfig).mockResolvedValue(Result.success(config));
    vi.mocked(buildAuthorizationUrlWithPAR).mockRejectedValue(
      new Error("Failed to reach PAR endpoint")
    );

    const req = new RequestBuilder().withSession({}).build();
    const res = mockResponse();
    const next = vi.fn();

    // act
    await checkAuthMiddleware(req, res, next);

    // assert
    expect(res.redirect).toHaveBeenCalledWith(PATH_NAMES["500_ERROR"]);
    expect(req.session.codeVerifier).toBeUndefined();
    expect(req.session.state).toBeUndefined();
    expect(req.session.nonce).toBeUndefined();
  });
});
