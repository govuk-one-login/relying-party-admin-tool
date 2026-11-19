/* eslint-disable no-unused-vars */
/* eslint-disable no-empty-pattern */
import {
  CreateTableCommand,
  DeleteTableCommand,
  DynamoDBClient,
} from "@aws-sdk/client-dynamodb";
import { DynamoDBDocument } from "@aws-sdk/lib-dynamodb";
import { test } from "vitest";
import { User } from "../src/models/user.js";
import { logger } from "../src/utils/logger.js";
import { Service } from "../src/models/service.js";
import { Relation } from "../src/models/relation.js";
import { ClientServiceSummary, ClientSummary } from "../src/models/client.js";

export interface TestFixtures {
  addUserToDynamo: (user: User) => Promise<void>;
  getUserFromDynamo: (
    userId: string
  ) => Promise<{ id: string; name: string; email: string } | undefined>;
  deleteUserFromDynamo: (user: User) => Promise<void>;
  addUserRelationToDynamo: (relation: Relation) => Promise<void>;
  userPermissionExistsInDynamo: (relation: Relation) => Promise<boolean>;
  deleteUserRelationFromDynamo: (relation: Relation) => Promise<void>;
  addServiceToDynamo: (service: Service) => Promise<void>;
  getServiceFromDynamo: (serviceId: string) => Promise<any>;
  deleteServiceFromDynamo: (service: Service) => Promise<void>;
  addClientsToDynamo: (clients: ClientServiceSummary[]) => Promise<void>;
  getClientFromDynamo: (
    serviceId: string,
    env: "production" | "integration",
    clientId: string
  ) => Promise<ClientSummary>;
  getAllClientsByServiceId: (
    serviceId: string,
    env: "production" | "integration"
  ) => Promise<ClientSummary[]>;
  deleteClientsFromDynamo: (clients: ClientServiceSummary[]) => Promise<void>;
}

const dyanmoDbDocClient = DynamoDBDocument.from(
  new DynamoDBClient({
    region: "eu-west-2",
    ...(process.env.FLOCI_ENDPOINT && {
      endpoint: process.env.FLOCI_ENDPOINT,
    }),
  })
);

export const integrationTest = test.extend<TestFixtures>({
  addUserToDynamo: [
    async ({}, use) => {
      await use(async (user: User) => {
        await dyanmoDbDocClient.put({
          TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
          Item: {
            subject: `user:${user.id}`,
            email: user.email,
            name: user.name,
            sk: "user",
          },
        });
      });
    },
    { scope: "file" },
  ],

  getUserFromDynamo: async ({}, use) => {
    await use(async (userId: string) => {
      const item = (
        await dyanmoDbDocClient.get({
          TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
          Key: { subject: `user:${userId}`, sk: "user" },
        })
      ).Item;
      if (!item) return;
      return {
        id: item.subject.substring(5),
        name: item.name,
        email: item.email,
      };
    });
  },

  deleteUserFromDynamo: [
    async ({}, use) => {
      await use(async (user: User) => {
        await dyanmoDbDocClient.delete({
          TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
          Key: {
            subject: `user:${user.id}`,
            sk: "user",
          },
        });
      });
    },
    { scope: "file" },
  ],

  addUserRelationToDynamo: [
    async ({}, use) => {
      await use(async (relation: Relation) => {
        await dyanmoDbDocClient.put({
          TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
          Item: {
            subject: `user:${relation.userId}`,
            sk: `relation#${relation.object}#${relation.relation}`,
            object: `${relation.object}`,
            relation: `${relation.relation}`,
          },
        });
      });
    },
    { scope: "file" },
  ],

  userPermissionExistsInDynamo: async ({}, use) => {
    await use(async (relation: Relation) => {
      const item = (
        await dyanmoDbDocClient.get({
          TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
          Key: {
            subject: `user:${relation.userId}`,
            sk: `relation#${relation.object}#${relation.relation}`,
          },
        })
      ).Item;
      return Boolean(item);
    });
  },

  deleteUserRelationFromDynamo: [
    async ({}, use) => {
      await use(async (relation: Relation) => {
        await dyanmoDbDocClient.delete({
          TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
          Key: {
            subject: `user:${relation.userId}`,
            sk: `relation#${relation.object}#${relation.relation}`,
          },
        });
      });
    },
    { scope: "file" },
  ],

  addServiceToDynamo: [
    async ({}, use) => {
      await use(async (service: Service) => {
        await dyanmoDbDocClient.put({
          TableName: `${process.env.VITEST_WORKER_ID}-services`,
          Item: {
            serviceId: service.serviceId,
            name: service.name,
            sk: "service",
          },
        });
      });
    },
    { scope: "file" },
  ],

  getServiceFromDynamo: async ({}, use) => {
    await use(async (serviceId: string) => {
      return (
        await dyanmoDbDocClient.get({
          TableName: `${process.env.VITEST_WORKER_ID}-services`,
          Key: { serviceId: serviceId, sk: "service" },
        })
      ).Item;
    });
  },

  deleteServiceFromDynamo: [
    async ({}, use) => {
      await use(async (service: Service) => {
        await dyanmoDbDocClient.delete({
          TableName: `${process.env.VITEST_WORKER_ID}-services`,
          Key: {
            serviceId: service.serviceId,
            sk: "service",
          },
        });
      });
    },
    { scope: "file" },
  ],

  addClientsToDynamo: [
    async ({}, use) => {
      await use(async (clients: ClientServiceSummary[]) => {
        for (const client of clients) {
          await dyanmoDbDocClient.put({
            TableName: `${process.env.VITEST_WORKER_ID}-services`,
            Item: {
              serviceId: client.serviceId,
              name: client.name,
              sk: `client#${client.env}#${client.clientId}`,
              env: client.env,
              clientId: client.clientId,
            },
          });
        }
      });
    },
    { scope: "file" },
  ],

  getClientFromDynamo: async ({}, use) => {
    await use(
      async (
        serviceId: string,
        env: "production" | "integration",
        clientId: string
      ): Promise<ClientSummary> => {
        const item = (
          await dyanmoDbDocClient.get({
            TableName: `${process.env.VITEST_WORKER_ID}-services`,
            Key: {
              serviceId: serviceId,
              sk: `client#${env}#${clientId}`,
            },
          })
        ).Item;

        return {
          clientId: item?.clientId,
          name: item?.name,
          env: item?.env,
        };
      }
    );
  },

  getAllClientsByServiceId: async ({}, use) => {
    await use(async (serviceId: string): Promise<ClientSummary[]> => {
      const result = await dyanmoDbDocClient.query({
        TableName: `${process.env.VITEST_WORKER_ID}-services`,
        KeyConditionExpression: "serviceId = :pk AND begins_with(sk, :prefix)",
        ExpressionAttributeValues: {
          ":pk": serviceId,
          ":prefix": "client#",
        },
      });

      if (!result.Items) {
        return [];
      }

      return result.Items.map((serviceClientRelation) => {
        const sk = serviceClientRelation["sk"].split("#");
        return {
          clientId: sk[2],
          name: serviceClientRelation["name"],
          env: serviceClientRelation["env"],
        };
      });
    });
  },

  deleteClientsFromDynamo: [
    async ({}, use) => {
      await use(async (clients: ClientServiceSummary[]) => {
        for (const client of clients) {
          await dyanmoDbDocClient.delete({
            TableName: `${process.env.VITEST_WORKER_ID}-services`,
            Key: {
              serviceId: client.serviceId,
              sk: `client#${client.env}#${client.clientId}`,
            },
          });
        }
      });
    },
    { scope: "file" },
  ],
});

integrationTest.beforeAll(async () => {
  logger.info("Creating user permissions table");
  await createUserPermissionsTable(dyanmoDbDocClient);
  logger.info("Creating services table");
  await createServicesTable(dyanmoDbDocClient);
  logger.info("Creating session table");
  await createSessionTable(dyanmoDbDocClient);
});

integrationTest.afterAll(async () => {
  try {
    logger.info("Deleting user permissions table");
    await deleteUserPermissionsTable(dyanmoDbDocClient);
    logger.info("Deleting services table");
    await deleteServicesTable(dyanmoDbDocClient);
    logger.info("Deleting session table");
    await deleteSessionTable(dyanmoDbDocClient);
  } catch {
    logger.info("Table does not exist");
  }
});

const createUserPermissionsTable = async (dynamoClient: DynamoDBClient) => {
  const command = new CreateTableCommand({
    TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
    AttributeDefinitions: [
      {
        AttributeName: "subject",
        AttributeType: "S",
      },
      {
        AttributeName: "sk",
        AttributeType: "S",
      },
    ],
    KeySchema: [
      {
        AttributeName: "subject",
        KeyType: "HASH",
      },
      {
        AttributeName: "sk",
        KeyType: "RANGE",
      },
    ],
    BillingMode: "PAY_PER_REQUEST",
  });
  await dynamoClient.send(command);
};

const deleteUserPermissionsTable = async (dynamoClient: DynamoDBClient) => {
  const command = new DeleteTableCommand({
    TableName: `${process.env.VITEST_WORKER_ID}-user-permissions`,
  });

  await dynamoClient.send(command);
};

const createServicesTable = async (dynamoClient: DynamoDBClient) => {
  const command = new CreateTableCommand({
    TableName: `${process.env.VITEST_WORKER_ID}-services`,
    AttributeDefinitions: [
      {
        AttributeName: "serviceId",
        AttributeType: "S",
      },
      {
        AttributeName: "sk",
        AttributeType: "S",
      },
    ],
    KeySchema: [
      {
        AttributeName: "serviceId",
        KeyType: "HASH",
      },
      {
        AttributeName: "sk",
        KeyType: "RANGE",
      },
    ],
    BillingMode: "PAY_PER_REQUEST",
  });
  await dynamoClient.send(command);
};

const deleteServicesTable = async (dynamoClient: DynamoDBClient) => {
  const command = new DeleteTableCommand({
    TableName: `${process.env.VITEST_WORKER_ID}-services`,
  });

  await dynamoClient.send(command);
};

const createSessionTable = async (dynamoClient: DynamoDBClient) => {
  const command = new CreateTableCommand({
    TableName: `${process.env.VITEST_WORKER_ID}-frontend-sessions`,
    AttributeDefinitions: [
      {
        AttributeName: "id",
        AttributeType: "S",
      },
    ],
    KeySchema: [
      {
        AttributeName: "id",
        KeyType: "HASH",
      },
    ],
    BillingMode: "PAY_PER_REQUEST",
  });
  await dynamoClient.send(command);
};

const deleteSessionTable = async (dynamoClient: DynamoDBClient) => {
  const command = new DeleteTableCommand({
    TableName: `${process.env.VITEST_WORKER_ID}-frontend-sessions`,
  });

  await dynamoClient.send(command);
};
