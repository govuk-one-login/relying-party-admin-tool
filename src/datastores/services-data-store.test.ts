import { mockClient } from "aws-sdk-client-mock";
import {
  BatchGetCommand,
  DynamoDBDocument,
  GetCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  getAllClientsByServiceId,
  getClientForService,
  getServiceByServiceId,
  getServicesByServiceIds,
} from "./services-data-store.js";
import { ClientEnvironment } from "../models/client-environment.js";

const TABLE_PREFIX = "test";
const TEST_SERVICE = {
  serviceId: "test-service-id",
  name: "Test Service",
};
const TEST_INT_CLIENT = {
  env: "integration",
  clientId: "test-client-id-1",
  name: "Test Int Client 1",
};

describe("Services data store tests", () => {
  const mockDynamo = mockClient(DynamoDBDocument);

  beforeEach(() => {
    mockDynamo.reset();
  });

  describe("getServiceByServiceId", () => {
    it("should get service by serviceId when service exists in dynamo", async () => {
      const serviceId = "test-service-id";

      mockDynamo
        .on(GetCommand, {
          TableName: `${TABLE_PREFIX}-services`,
          Key: {
            serviceId: serviceId,
            sk: "service",
          },
        })
        .resolves({
          Item: {
            serviceId: serviceId,
            sk: "service",
            name: TEST_SERVICE.name,
          },
        });

      const result = await getServiceByServiceId(serviceId);

      expect(result).toStrictEqual(TEST_SERVICE);
    });

    it("should get no service if service does not exist with serviceId", async () => {
      const serviceId = "not-a-service-id";

      mockDynamo
        .on(GetCommand, {
          TableName: `${TABLE_PREFIX}-services`,
          Key: {
            serviceId: serviceId,
            sk: "service",
          },
        })
        .resolves({});

      const result = await getServiceByServiceId(serviceId);

      expect(result).toBeUndefined();
    });
  });

  describe("getServicesByServiceIds", () => {
    const servicesTable = `${TABLE_PREFIX}-services`;
    const toKey = (serviceId: string) => ({ serviceId, sk: "service" });
    const toItem = (serviceId: string) => ({
      serviceId,
      sk: "service",
      name: `Service ${serviceId}`,
    });
    const toService = (serviceId: string) => ({
      serviceId,
      name: `Service ${serviceId}`,
    });

    // DynamoDB returns an empty UnprocessedKeys object when every key was processed.
    it("should get services by serviceIds in a single BatchGet request", async () => {
      mockDynamo.on(BatchGetCommand).resolves({
        Responses: { [servicesTable]: [toItem("1"), toItem("2")] },
        UnprocessedKeys: {},
      });

      const result = await getServicesByServiceIds(["1", "2"]);

      expect(result).toStrictEqual([toService("1"), toService("2")]);
      expect(mockDynamo).toHaveReceivedCommandTimes(BatchGetCommand, 1);
      expect(mockDynamo).toHaveReceivedCommandWith(BatchGetCommand, {
        RequestItems: {
          [servicesTable]: { Keys: [toKey("1"), toKey("2")] },
        },
      });
    });

    it("should skip serviceIds that do not exist", async () => {
      mockDynamo.on(BatchGetCommand).resolves({
        Responses: { [servicesTable]: [toItem("1")] },
        UnprocessedKeys: {},
      });

      const result = await getServicesByServiceIds(["1", "not-a-service-id"]);

      expect(result).toStrictEqual([toService("1")]);
    });

    it("should retry unprocessed keys until all are processed", async () => {
      mockDynamo
        .on(BatchGetCommand)
        .resolvesOnce({
          Responses: { [servicesTable]: [toItem("1")] },
          UnprocessedKeys: { [servicesTable]: { Keys: [toKey("2")] } },
        })
        .resolvesOnce({
          Responses: { [servicesTable]: [toItem("2")] },
          UnprocessedKeys: {},
        });

      const result = await getServicesByServiceIds(["1", "2"]);

      expect(result).toStrictEqual([toService("1"), toService("2")]);
      expect(mockDynamo).toHaveReceivedCommandTimes(BatchGetCommand, 2);
      expect(mockDynamo).toHaveReceivedNthCommandWith(BatchGetCommand, 2, {
        RequestItems: { [servicesTable]: { Keys: [toKey("2")] } },
      });
    });

    // DynamoDB rejects a BatchGet request with no keys.
    it("should return no services without calling dynamo when given no serviceIds", async () => {
      const result = await getServicesByServiceIds([]);

      expect(result).toStrictEqual([]);
      expect(mockDynamo).not.toHaveReceivedCommand(BatchGetCommand);
    });

    // DynamoDB rejects a BatchGet request with duplicate keys.
    it("should request each service once when given duplicate serviceIds", async () => {
      mockDynamo.on(BatchGetCommand).resolves({
        Responses: { [servicesTable]: [toItem("1")] },
        UnprocessedKeys: {},
      });

      const result = await getServicesByServiceIds(["1", "1"]);

      expect(result).toStrictEqual([toService("1")]);
      expect(mockDynamo).toHaveReceivedCommandWith(BatchGetCommand, {
        RequestItems: { [servicesTable]: { Keys: [toKey("1")] } },
      });
    });

    // DynamoDB rejects a BatchGet request with more than 100 keys.
    it("should split more than 100 serviceIds into multiple BatchGet requests", async () => {
      const serviceIds = Array.from({ length: 101 }, (_, index) => `${index}`);
      mockDynamo.on(BatchGetCommand).callsFake((input) => ({
        Responses: {
          [servicesTable]: input.RequestItems[servicesTable].Keys.map(
            (key: { serviceId: string }) => toItem(key.serviceId)
          ),
        },
        UnprocessedKeys: {},
      }));

      const result = await getServicesByServiceIds(serviceIds);

      expect(result).toStrictEqual(serviceIds.map(toService));
      expect(mockDynamo).toHaveReceivedCommandTimes(BatchGetCommand, 2);
      expect(mockDynamo).toHaveReceivedNthCommandWith(BatchGetCommand, 1, {
        RequestItems: {
          [servicesTable]: { Keys: serviceIds.slice(0, 100).map(toKey) },
        },
      });
      expect(mockDynamo).toHaveReceivedNthCommandWith(BatchGetCommand, 2, {
        RequestItems: { [servicesTable]: { Keys: [toKey("100")] } },
      });
    });

    it("should throw when the BatchGet request fails", async () => {
      const error = new Error("Dynamo unavailable");
      mockDynamo.on(BatchGetCommand).rejects(error);

      await expect(getServicesByServiceIds(["1"])).rejects.toThrow(error);
    });
  });

  describe("getClientsByServiceId", () => {
    it("should get clients by serviceId when client exists in dynamo", async () => {
      const serviceId = "test-service-id";

      mockDynamo
        .on(QueryCommand, {
          TableName: `${TABLE_PREFIX}-services`,
          KeyConditionExpression:
            "serviceId = :pk AND begins_with(sk, :prefix)",
          ExpressionAttributeValues: {
            ":pk": serviceId,
            ":prefix": "client#",
          },
        })
        .resolves({
          Items: [
            {
              serviceId: serviceId,
              sk: `client#${TEST_INT_CLIENT.env}#${TEST_INT_CLIENT.clientId}`,
              env: TEST_INT_CLIENT.env,
              clientId: TEST_INT_CLIENT.clientId,
              name: TEST_INT_CLIENT.name,
            },
          ],
        });

      const result = await getAllClientsByServiceId(serviceId);

      expect(result).toStrictEqual([TEST_INT_CLIENT]);
    });

    it("should get no client if client does not exist with serviceId", async () => {
      const serviceId = "not-a-service-id";

      mockDynamo
        .on(QueryCommand, {
          TableName: `${TABLE_PREFIX}-services`,
          KeyConditionExpression:
            "serviceId = :pk AND begins_with(sk, :prefix)",
          ExpressionAttributeValues: {
            ":pk": serviceId,
            ":prefix": "client#",
          },
        })
        .resolves({ Items: [] });

      const result = await getAllClientsByServiceId(serviceId);

      expect(result).toHaveLength(0);
    });

    it("should get clients from every page when the query result is paginated", async () => {
      const serviceId = "test-service-id";
      const otherClient = {
        env: "production",
        clientId: "test-client-id-2",
        name: "Test Prod Client 2",
      };
      const lastEvaluatedKey = {
        serviceId,
        sk: `client#${TEST_INT_CLIENT.env}#${TEST_INT_CLIENT.clientId}`,
      };

      mockDynamo
        .on(QueryCommand)
        .resolvesOnce({
          Items: [
            {
              serviceId,
              sk: `client#${TEST_INT_CLIENT.env}#${TEST_INT_CLIENT.clientId}`,
              env: TEST_INT_CLIENT.env,
              clientId: TEST_INT_CLIENT.clientId,
              name: TEST_INT_CLIENT.name,
            },
          ],
          LastEvaluatedKey: lastEvaluatedKey,
        })
        .resolvesOnce({
          Items: [
            {
              serviceId,
              sk: `client#${otherClient.env}#${otherClient.clientId}`,
              env: otherClient.env,
              clientId: otherClient.clientId,
              name: otherClient.name,
            },
          ],
        });

      const result = await getAllClientsByServiceId(serviceId);

      expect(result).toStrictEqual([TEST_INT_CLIENT, otherClient]);
      expect(mockDynamo).toHaveReceivedCommandTimes(QueryCommand, 2);
      expect(mockDynamo).toHaveReceivedNthCommandWith(QueryCommand, 2, {
        ExclusiveStartKey: lastEvaluatedKey,
      });
    });
  });

  describe("getClientForService", () => {
    it("should get a client related to a serviceId when client exists in dynamo", async () => {
      const serviceId = "test-service-id";

      mockDynamo
        .on(GetCommand, {
          TableName: `${TABLE_PREFIX}-services`,
          Key: {},
        })
        .resolves({
          Item: {
            serviceId: serviceId,
            sk: `client#${TEST_INT_CLIENT.env}#${TEST_INT_CLIENT.clientId}`,
            env: TEST_INT_CLIENT.env,
            clientId: TEST_INT_CLIENT.clientId,
            name: TEST_INT_CLIENT.name,
          },
        });

      const result = await getClientForService(
        serviceId,
        TEST_INT_CLIENT.clientId,
        TEST_INT_CLIENT.env as ClientEnvironment
      );

      expect(result).toStrictEqual({ ...TEST_INT_CLIENT, serviceId });
    });

    it("should get no client if client does not exist with serviceId", async () => {
      const serviceId = "not-a-service-id";
      mockDynamo
        .on(GetCommand, {
          TableName: `${TABLE_PREFIX}-services`,
          Key: {},
        })
        .resolves({
          Item: undefined,
        });

      const result = await getClientForService(
        serviceId,
        TEST_INT_CLIENT.clientId,
        TEST_INT_CLIENT.env as ClientEnvironment
      );

      expect(result).toBeUndefined();
    });
  });
});
