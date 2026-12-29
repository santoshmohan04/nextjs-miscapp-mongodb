import mongoose from "mongoose";

export const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) return;
  const isTest = process.env.NODE_ENV === "test" || process.env.E2E_TEST_DB === "1";
  const uri =
    isTest && process.env.MONGODB_TEST_CONNECTION_STRING
      ? process.env.MONGODB_TEST_CONNECTION_STRING
      : (process.env.MONGODB_CONNECTION_STRING as string);
  const dbName =
    isTest && !process.env.MONGODB_TEST_CONNECTION_STRING
      ? process.env.MONGODB_TEST_DB_NAME || "miscapp_test"
      : undefined;
  await mongoose.connect(uri, dbName ? { dbName } : undefined);
};
