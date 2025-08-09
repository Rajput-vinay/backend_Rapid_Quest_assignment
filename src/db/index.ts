import mongoose from "mongoose";
import env from "../zodSchemas/envSchema";
import logger from "../utils/logger";

export async function connectDB() {
  try {
    await mongoose.connect(env.mongoUrl);
    logger.info("Mongoose connected");
  } catch (error) {
    logger.error("db Connection issue")
  }
}
