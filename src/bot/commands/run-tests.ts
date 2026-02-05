// src/bot/commands/run-tests.ts

import {
  BotCommand,
  CommandParams,
  CommandResponse,
} from "../../types/bot.types";
import { TestRunConfig } from "../../types/test.types";
import { TestRunnerService } from "../../services/test-runner";
import { logger } from "../../utils/logger";

export const runTestsCommand: BotCommand = {
  name: "run-tests",
  description: "Execute automated tests with optional filters",
  requiredRole: "developer",
  aliases: ["test", "run"],

  async execute(params: CommandParams): Promise<CommandResponse> {
    try {
      // Parse parameters
      const config: TestRunConfig = {
        suite: params.args.get("suite") as string,
        tags: params.args.has("tags")
          ? (params.args.get("tags") as string).split(",")
          : undefined,
        environment: (params.args.get("env") as any) || "staging",
        workers: params.args.has("workers")
          ? parseInt(params.args.get("workers") as string)
          : undefined,
        headed: params.args.has("headed"),
        retries: params.args.has("retries")
          ? parseInt(params.args.get("retries") as string)
          : undefined,
        project: params.args.get("project") as string,
      };

      // Validate config
      if (
        config.suite &&
        !["auth", "transfers", "loans", "all"].includes(config.suite)
      ) {
        return {
          success: false,
          message: "Invalid test suite",
          error: "Valid suites: auth, transfers, loans, all",
        };
      }

      logger.info(`Starting test run with config:`, config);

      // Create test runner
      const runner = new TestRunnerService();

      // Start test execution (async)
      const runId = await runner.startTestRun(config, params.user);

      return {
        success: true,
        message: `✅ Test run started\n\nRun ID: ${runId}\nSuite: ${config.suite || "all"}\nEnvironment: ${config.environment}\n\nUse \`/test-status --run-id=${runId}\` to check progress.`,
        data: { runId, config },
      };
    } catch (error) {
      logger.error("Error executing run-tests command:", error);
      return {
        success: false,
        message: "Failed to start test run",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
};
