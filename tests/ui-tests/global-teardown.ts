import { DynamoDBClient, DeleteItemCommand } from "@aws-sdk/client-dynamodb";
import { FullConfig } from "@playwright/test";

const client = new DynamoDBClient({
  region: "eu-west-2",
  ...(process.env.FLOCI_ENDPOINT && {
    endpoint: process.env.FLOCI_ENDPOINT,
  }),
});

const deleteDataFromTable = async (deleteItemCommand: DeleteItemCommand) => {
  try {
    await client.send(deleteItemCommand);
  } catch (err: any) {
    if (err.name !== "ConditionalCheckFailedException") {
      throw err;
    }
  }
};

const globalTeardown = async (config: FullConfig) => {
  // TODO: Implement teardown hooks
};

export default globalTeardown;
