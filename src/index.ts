// src/index.ts

import dotenv from "dotenv";
import { QABot } from "./bot/bot";
import { runTestsCommand } from "./bot/commands/run-tests";
import { healthCheckCommand } from "./bot/commands/health-check";
import { coverageCommand } from "./bot/commands/coverage";
import { logger } from "./utils/logger";
import express from "express";
import { BotUser } from "./types/bot.types";

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ["BOT_PREFIX", "API_BASE_URL"];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    logger.error(`Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// Initialize bot
const bot = new QABot({
  prefix: process.env.BOT_PREFIX || "/",
  adminUsers: process.env.ADMIN_USERS?.split(",") || [],
  developerUsers: process.env.DEVELOPER_USERS?.split(",") || [],
  webhookUrl: process.env.WEBHOOK_URL,
  webhookSecret: process.env.WEBHOOK_SECRET,
});

// Register commands
bot.registerCommand(runTestsCommand);
bot.registerCommand(healthCheckCommand);
bot.registerCommand(coverageCommand);

logger.info("QA Automation Bot initialized successfully");

// Create Express server for webhooks and API
const app = express();
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Webhook endpoint for command execution
app.post("/webhook/command", async (req, res) => {
  try {
    const { command, user } = req.body;

    if (!command || !user) {
      return res.status(400).json({ error: "Missing command or user" });
    }

    // Create bot user
    const botUser: BotUser = {
      id: user.id,
      username: user.username,
      role: getUserRole(user.username),
    };

    // Process command
    const response = await bot.processCommand(command, botUser);

    res.json(response);
  } catch (error) {
    logger.error("Error processing webhook command:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Webhook endpoint for CI/CD triggers
app.post("/webhook/trigger", async (req, res) => {
  try {
    const { event, environment, suite } = req.body;

    logger.info("Received CI/CD trigger", { event, environment, suite });

    // Auto-trigger tests based on event
    const command = `/run-tests --env=${environment} --suite=${suite || "all"}`;

    const botUser: BotUser = {
      id: "system",
      username: "ci-system",
      role: "admin",
    };

    const response = await bot.processCommand(command, botUser);

    res.json(response);
  } catch (error) {
    logger.error("Error processing CI trigger:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get available commands
app.get("/commands", (req, res) => {
  const username = (req.query.username as string) || "guest";
  const role = getUserRole(username);

  const botUser: BotUser = {
    id: "unknown",
    username,
    role,
  };

  const commands = bot.getAvailableCommands(botUser);
  res.json({
    commands: commands.map((cmd) => ({
      name: cmd.name,
      description: cmd.description,
      requiredRole: cmd.requiredRole,
      aliases: cmd.aliases,
    })),
  });
});

// Get help
app.get("/help", (req, res) => {
  const username = (req.query.username as string) || "guest";
  const role = getUserRole(username);

  const botUser: BotUser = {
    id: "unknown",
    username,
    role,
  };

  const help = bot.getHelp(botUser);
  res.json({ help });
});

// Helper function to determine user role
function getUserRole(username: string): "admin" | "developer" | "viewer" {
  const adminUsers = process.env.ADMIN_USERS?.split(",") || [];
  const developerUsers = process.env.DEVELOPER_USERS?.split(",") || [];

  if (adminUsers.includes(username)) {
    return "admin";
  } else if (developerUsers.includes(username)) {
    return "developer";
  } else {
    return "viewer";
  }
}

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  logger.info(`QA Bot server listening on port ${PORT}`);
  logger.info(`Webhook endpoint: http://localhost:${PORT}/webhook/command`);
  logger.info(`Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  logger.info("SIGINT received, shutting down gracefully");
  process.exit(0);
});

export default app;
