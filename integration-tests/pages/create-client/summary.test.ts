import request, { Response } from "supertest";
import TestAgent from "supertest/lib/agent.js";
import * as cheerio from "cheerio";
import { PATH_NAMES } from "../../../src/app.constants.js";
import { integrationTest } from "../../base.js";
import {
  createTestRelation,
  createTestService,
  createTestUser,
  getServicePaths,
  testComponent,
} from "../../helpers/helpers.js";
import { randomUUID } from "crypto";
import { createTestApp } from "../../helpers/create-test-app.js";
import {
  defaultBaseClientValues,
  defaultClientSecretClientValues,
  defaultIdentityVerificationNotSupportedClientValues,
  defaultIdentityVerificationSupportedClientValues,
  defaultJWKSClientValues,
} from "../../helpers/default-client-values.js";

describe("Integration:: create client summary", () => {
  let token: string | string[] | undefined;
  let requestAgent: TestAgent;
  const existingUserId = randomUUID();
  const serviceId = randomUUID();

  const existingService = createTestService(serviceId);
  const existingUser = createTestUser(existingUserId);
  const existingRelation = createTestRelation(serviceId, existingUserId);

  integrationTest.beforeAll(
    async ({
      addUserToDynamo,
      addUserRelationToDynamo,
      addServiceToDynamo,
    }) => {
      await addUserToDynamo(existingUser);
      await addUserRelationToDynamo(existingRelation);
      await addServiceToDynamo(existingService);

      const { createApp } = await import("../../../src/app.js");
      requestAgent = request.agent(await createApp());

      await requestAgent
        .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
        .then((res: Response) => {
          const $ = cheerio.load(res.text);
          token = $("[name=_csrf]").val();
        });
    }
  );

  integrationTest.afterAll(
    async ({
      deleteUserFromDynamo,
      deleteUserRelationFromDynamo,
      deleteServiceFromDynamo,
    }) => {
      await deleteUserFromDynamo(existingUser);
      await deleteUserRelationFromDynamo(existingRelation);
      await deleteServiceFromDynamo(existingService);
    }
  );

  integrationTest("should return create client summary page", async () => {
    const res = await requestAgent.get(
      getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId)
    );
    expect(res.statusCode).toBe(200);
  });

  integrationTest(
    "should redirect to forbidden when csrf not present",
    async () => {
      const res = await requestAgent
        .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
        .type("form")
        .send();
      expect(res.statusCode).toBe(403);
      expect(res.text).toContain("You do not have access to this page.");
    }
  );

  integrationTest(
    "should fail validation when all client fields are empty",
    async () => {
      const res = await requestAgent
        .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
        .type("form")
        .send({
          _csrf: token,
        });
      const $ = cheerio.load(res.text);
      expect(res.statusCode).toBe(400);
      expect($(testComponent("error-summary")).text()).toContain(
        "Enter your client name"
      );
      expect($(testComponent("error-summary")).text()).toContain(
        "You must set a client authentication method"
      );
      expect($(testComponent("error-summary")).text()).toContain(
        "You must have at least one redirect URL"
      );
      expect($(testComponent("error-summary")).text()).toContain(
        'Scopes must contain "openid"'
      );
      expect($(testComponent("error-summary")).text()).toContain(
        "Choose an option to support identity verification or not"
      );
      expect($(testComponent("error-summary")).text()).toContain(
        "You must select one level of confidence"
      );
    }
  );

  describe("jwks url validation", () => {
    let jwksUrlRequestAgent: TestAgent;
    let jwksUrlToken: string | string[] | undefined;

    integrationTest(
      "should fail validation when client authentication method is JWKS and empty jwks endpoint",
      async () => {
        jwksUrlRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "JWKS",
            },
          })
        );

        await jwksUrlRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            jwksUrlToken = $("[name=_csrf]").val();
          });

        const res = await jwksUrlRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: jwksUrlToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Enter a JWKS endpoint URL"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client token authentication method is not private_key_jwt",
      async () => {
        jwksUrlRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "JWKS",
              jwksURL: "https://url.com",
              clientTokenAuthenticationMethod: "client_secret_post",
            },
          })
        );

        await jwksUrlRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            jwksUrlToken = $("[name=_csrf]").val();
          });

        const res = await jwksUrlRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: jwksUrlToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Token authentication method must be private_key_jwt if client authentication method is a JWKS URL"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client token authentication method is empty",
      async () => {
        jwksUrlRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "JWKS",
              jwksURL: "https://url.com",
            },
          })
        );

        await jwksUrlRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            jwksUrlToken = $("[name=_csrf]").val();
          });

        const res = await jwksUrlRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: jwksUrlToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Token authentication method must be private_key_jwt if client authentication method is a JWKS URL"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should pass validation when client authentication method is JWKS and valid url",
      async ({ getAllClientsByServiceId }) => {
        jwksUrlRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              ...defaultBaseClientValues,
              ...defaultIdentityVerificationNotSupportedClientValues,
              clientAuthenticationMethod: "JWKS",
              jwksURL: "https://url.com",
              clientTokenAuthenticationMethod: "private_key_jwt",
            },
          })
        );

        await jwksUrlRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            jwksUrlToken = $("[name=_csrf]").val();
          });

        const res = await jwksUrlRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: jwksUrlToken,
          })
          .expect(
            "Location",
            getServicePaths(PATH_NAMES.CREATE_CLIENT_SUCCESS, serviceId)
          );
        expect(res.statusCode).toBe(302);

        const clientsForService = await getAllClientsByServiceId(
          serviceId,
          "integration"
        );
        expect(clientsForService).not.toEqual([]);
        clientsForService.forEach((client) => {
          expect(client).toMatchObject({
            clientId: expect.any(String),
            name: "Test client",
            env: "integration",
          });
        });
      }
    );
  });

  describe("public key validation", () => {
    let publicKeyRequestAgent: TestAgent;
    let publicKeyToken: string | string[] | undefined;

    integrationTest(
      "should fail validation when client authentication method is STATIC and empty public key",
      async () => {
        publicKeyRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "STATIC",
            },
          })
        );

        await publicKeyRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            publicKeyToken = $("[name=_csrf]").val();
          });

        const res = await publicKeyRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: publicKeyToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Enter a public key"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client token authentication method is not private_key_jwt",
      async () => {
        const validPublicKey =
          "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAluh9PbrQX91wl58R5QBG\n4SYgzR4ZlOL1Fj232nkLrLi/iLCWGLeL9Uil884zb3GcMY7wPhP5HbzXYSM9zxAr\nRdQ94s0mEi6v5Kuz07hF1UBMOCDrGRjSfFGQXx51ZXW8tqPTi6kR1U6F3CC7Qu1B\ny7cQDU6t6dBntEmSHK4mgbEnqL+6+tk/YLQtNZ3+E2HpOPaZIaRcVLpzATTrIqyI\nH5YhK2dQFhau04zPMAc/MLF8mQ1cMtYAbxopY91CsOVcmdni4cZYjquCP+Sx0dGK\nmBL3MQhqiWdmXyFlo1NKyHxn9/5zOP5lAi05dHgqjUC7AoF4nKedq0UbH2uxL72b\nrwIDAQAB\n-----END PUBLIC KEY-----"; // pragma: allowlist secret

        publicKeyRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "STATIC",
              publicKey: validPublicKey,
              clientTokenAuthenticationMethod: "client_secret_post",
            },
          })
        );

        await publicKeyRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            publicKeyToken = $("[name=_csrf]").val();
          });

        const res = await publicKeyRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: publicKeyToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Token authentication method must be private_key_jwt if client authentication method is a public key"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client token authentication method is empty",
      async () => {
        const validPublicKey =
          "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAluh9PbrQX91wl58R5QBG\n4SYgzR4ZlOL1Fj232nkLrLi/iLCWGLeL9Uil884zb3GcMY7wPhP5HbzXYSM9zxAr\nRdQ94s0mEi6v5Kuz07hF1UBMOCDrGRjSfFGQXx51ZXW8tqPTi6kR1U6F3CC7Qu1B\ny7cQDU6t6dBntEmSHK4mgbEnqL+6+tk/YLQtNZ3+E2HpOPaZIaRcVLpzATTrIqyI\nH5YhK2dQFhau04zPMAc/MLF8mQ1cMtYAbxopY91CsOVcmdni4cZYjquCP+Sx0dGK\nmBL3MQhqiWdmXyFlo1NKyHxn9/5zOP5lAi05dHgqjUC7AoF4nKedq0UbH2uxL72b\nrwIDAQAB\n-----END PUBLIC KEY-----"; // pragma: allowlist secret

        publicKeyRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "STATIC",
              publicKey: validPublicKey,
            },
          })
        );

        await publicKeyRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            publicKeyToken = $("[name=_csrf]").val();
          });

        const res = await publicKeyRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: publicKeyToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Token authentication method must be private_key_jwt if client authentication method is a public key"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should pass validation when client authentication method is STATIC and valid public key",
      async ({ getAllClientsByServiceId }) => {
        const validPublicKey =
          "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAluh9PbrQX91wl58R5QBG\n4SYgzR4ZlOL1Fj232nkLrLi/iLCWGLeL9Uil884zb3GcMY7wPhP5HbzXYSM9zxAr\nRdQ94s0mEi6v5Kuz07hF1UBMOCDrGRjSfFGQXx51ZXW8tqPTi6kR1U6F3CC7Qu1B\ny7cQDU6t6dBntEmSHK4mgbEnqL+6+tk/YLQtNZ3+E2HpOPaZIaRcVLpzATTrIqyI\nH5YhK2dQFhau04zPMAc/MLF8mQ1cMtYAbxopY91CsOVcmdni4cZYjquCP+Sx0dGK\nmBL3MQhqiWdmXyFlo1NKyHxn9/5zOP5lAi05dHgqjUC7AoF4nKedq0UbH2uxL72b\nrwIDAQAB\n-----END PUBLIC KEY-----"; // pragma: allowlist secret

        publicKeyRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              ...defaultBaseClientValues,
              ...defaultIdentityVerificationNotSupportedClientValues,
              clientAuthenticationMethod: "STATIC",
              publicKey: validPublicKey,
              clientTokenAuthenticationMethod: "private_key_jwt",
            },
          })
        );

        await publicKeyRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            publicKeyToken = $("[name=_csrf]").val();
          });

        const res = await publicKeyRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: publicKeyToken,
          })
          .expect(
            "Location",
            getServicePaths(PATH_NAMES.CREATE_CLIENT_SUCCESS, serviceId)
          );
        expect(res.statusCode).toBe(302);

        const clientsForService = await getAllClientsByServiceId(
          serviceId,
          "integration"
        );
        expect(clientsForService).not.toEqual([]);
        clientsForService.forEach((client) => {
          expect(client).toMatchObject({
            clientId: expect.any(String),
            name: "Test client",
            env: "integration",
          });
        });
      }
    );
  });

  describe("client secret validation", () => {
    let clientSecretRequestAgent: TestAgent;
    let clientSecretToken: string | string[] | undefined;

    integrationTest(
      "should fail validation when client authentication method is CLIENT_SECRET and empty client secret",
      async () => {
        clientSecretRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "CLIENT_SECRET",
            },
          })
        );

        await clientSecretRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            clientSecretToken = $("[name=_csrf]").val();
          });

        const res = await clientSecretRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: clientSecretToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Enter a client secret"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client token authentication method is not client_secret_post",
      async () => {
        clientSecretRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "CLIENT_SECRET",
              clientSecret: "client-secret", // pragma: allowlist secret
              clientTokenAuthenticationMethod: "private_key_jwt",
            },
          })
        );

        await clientSecretRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            clientSecretToken = $("[name=_csrf]").val();
          });

        const res = await clientSecretRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: clientSecretToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Token authentication method must be client_secret_post if client authentication method is client secret"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client token authentication method is empty",
      async () => {
        clientSecretRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              clientAuthenticationMethod: "CLIENT_SECRET",
              clientSecret: "client-secret", // pragma: allowlist secret
            },
          })
        );

        await clientSecretRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            clientSecretToken = $("[name=_csrf]").val();
          });

        const res = await clientSecretRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: clientSecretToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Token authentication method must be client_secret_post if client authentication method is client secret"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should pass validation when client authentication method is CLIENT_SECRET and valid client secret",
      async ({ getAllClientsByServiceId }) => {
        clientSecretRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              ...defaultBaseClientValues,
              ...defaultIdentityVerificationNotSupportedClientValues,
              clientAuthenticationMethod: "CLIENT_SECRET",
              clientSecret: "client-secret", // pragma: allowlist secret
              clientTokenAuthenticationMethod: "client_secret_post",
            },
          })
        );

        await clientSecretRequestAgent
          .get(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            clientSecretToken = $("[name=_csrf]").val();
          });

        const res = await clientSecretRequestAgent
          .post(getServicePaths(PATH_NAMES.CREATE_CLIENT_SUMMARY, serviceId))
          .type("form")
          .send({
            _csrf: clientSecretToken,
          })
          .expect(
            "Location",
            getServicePaths(PATH_NAMES.CREATE_CLIENT_SUCCESS, serviceId)
          );
        expect(res.statusCode).toBe(302);

        const clientsForService = await getAllClientsByServiceId(
          serviceId,
          "integration"
        );
        expect(clientsForService).not.toEqual([]);
        clientsForService.forEach((client) => {
          expect(client).toMatchObject({
            clientId: expect.any(String),
            name: "Test client",
            env: "integration",
          });
        });
      }
    );
  });

  describe("identity verification supported", () => {
    let identityVerificationSupportedRequestAgent: TestAgent;
    let identityVerificationSupportedToken: string | string[] | undefined;

    integrationTest(
      "should fail validation when client authentication method is CLIENT_SECRET",
      async () => {
        identityVerificationSupportedRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              ...defaultBaseClientValues,
              ...defaultIdentityVerificationSupportedClientValues,
              ...defaultClientSecretClientValues,
            },
          })
        );

        await identityVerificationSupportedRequestAgent
          .get(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUMMARY,
              existingService.serviceId
            )
          )
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            identityVerificationSupportedToken = $("[name=_csrf]").val();
          });

        const res = await identityVerificationSupportedRequestAgent
          .post(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUMMARY,
              existingService.serviceId
            )
          )
          .type("form")
          .send({
            _csrf: identityVerificationSupportedToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "Identity verification cannot be supported if client secret is used as authentication method"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should fail validation when client level of confidence is not selected",
      async () => {
        identityVerificationSupportedRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              ...defaultBaseClientValues,
              ...defaultJWKSClientValues,
              isIdentityVerificationSupported: true,
              claims: [],
              landingPageUrl: "https://test.com/landing-page",
            },
          })
        );

        await identityVerificationSupportedRequestAgent
          .get(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUMMARY,
              existingService.serviceId
            )
          )
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            identityVerificationSupportedToken = $("[name=_csrf]").val();
          });

        const res = await identityVerificationSupportedRequestAgent
          .post(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUMMARY,
              existingService.serviceId
            )
          )
          .type("form")
          .send({
            _csrf: identityVerificationSupportedToken,
          });
        const $ = cheerio.load(res.text);
        expect($(testComponent("error-summary")).text()).toContain(
          "You must select one level of confidence"
        );
        expect(res.statusCode).toBe(400);
      }
    );

    integrationTest(
      "should pass validation with valid config",
      async ({ getAllClientsByServiceId }) => {
        identityVerificationSupportedRequestAgent = request.agent(
          await createTestApp({
            newClientConfig: {
              ...defaultBaseClientValues,
              ...defaultIdentityVerificationSupportedClientValues,
              ...defaultJWKSClientValues,
            },
          })
        );

        await identityVerificationSupportedRequestAgent
          .get(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUMMARY,
              existingService.serviceId
            )
          )
          .then((res: Response) => {
            const $ = cheerio.load(res.text);
            identityVerificationSupportedToken = $("[name=_csrf]").val();
          });

        const res = await identityVerificationSupportedRequestAgent
          .post(
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUMMARY,
              existingService.serviceId
            )
          )
          .type("form")
          .send({
            _csrf: identityVerificationSupportedToken,
          })
          .expect(
            "Location",
            getServicePaths(
              PATH_NAMES.CREATE_CLIENT_SUCCESS,
              existingService.serviceId
            )
          );
        expect(res.statusCode).toBe(302);

        const clientsForService = await getAllClientsByServiceId(
          serviceId,
          "integration"
        );
        expect(clientsForService).not.toEqual([]);
        clientsForService.forEach((client) => {
          expect(client).toMatchObject({
            clientId: expect.any(String),
            name: "Test client",
            env: "integration",
          });
        });
      }
    );
  });
});
