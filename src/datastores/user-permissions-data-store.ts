import { paginateQuery } from "@aws-sdk/lib-dynamodb";
import { Relation } from "../models/relation.js";
import { User, UserEntry } from "../models/user.js";
import { dynamoDocClient } from "../utils/dynamo.js";

export const userPermissionsTableName = `${process.env.ENVIRONMENT ?? "test"}-user-permissions`;

export const getUser = async (id: string): Promise<User | undefined> => {
  const result = await dynamoDocClient.get({
    TableName: userPermissionsTableName,
    Key: { subject: `user:${id}`, sk: "user" },
  });
  if (!result.Item) {
    return;
  }
  return {
    id: result.Item.subject.substring(5), // remove the "user:" bit from subject
    name: result.Item.name,
    email: result.Item.email,
  } as User;
};

export const addUser = async (
  userId: string,
  email: string,
  name: string
): Promise<void> => {
  await dynamoDocClient.put({
    TableName: userPermissionsTableName,
    Item: {
      subject: `user:${userId}`,
      sk: "user",
      email,
      name,
    } satisfies UserEntry,
  });
};

export const getServicesWithRelationForUser = async (
  id: string,
  relation: string
): Promise<string[]> => {
  const paginator = paginateQuery(
    { client: dynamoDocClient },
    {
      TableName: userPermissionsTableName,
      KeyConditionExpression: "subject = :pk AND begins_with(sk, :prefix)",
      FilterExpression: "relation = :relation",
      ExpressionAttributeValues: {
        ":pk": `user:${id}`,
        ":relation": relation,
        ":prefix": "relation#service:",
      },
      ExpressionAttributeNames: { "#object": "object" },
      ProjectionExpression: "#object",
    }
  );

  const serviceIds: string[] = [];
  for await (const page of paginator) {
    for (const item of page.Items ?? []) {
      serviceIds.push(item["object"].split(":")[1]);
    }
  }
  return serviceIds;
};

export const createUser = async (user: User): Promise<void> => {
  await dynamoDocClient.put({
    TableName: userPermissionsTableName,
    Item: {
      subject: `user:${user.id}`,
      sk: "user",
      email: user.email,
      name: user.name,
    },
    ConditionExpression: "attribute_not_exists(subject)",
  });
};

export const addUserPermission = async (relation: Relation): Promise<void> => {
  await dynamoDocClient.transactWrite({
    TransactItems: [
      {
        ConditionCheck: {
          TableName: userPermissionsTableName,
          Key: { subject: `user:${relation.userId}`, sk: "user" },
          ConditionExpression: "attribute_exists(subject)",
        },
      },
      {
        Put: {
          TableName: userPermissionsTableName,
          Item: {
            subject: `user:${relation.userId}`,
            sk: `relation#${relation.object}#${relation.relation}`,
            object: relation.object,
            relation: relation.relation,
          },
          ConditionExpression: "attribute_not_exists(sk)",
        },
      },
    ],
  });
};
