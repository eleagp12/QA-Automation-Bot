// src/bot/commands/coverage.ts

import {
  BotCommand,
  CommandParams,
  CommandResponse,
} from "../../types/bot.types";
import { CoverageService } from "../../services/coverage";
import { logger } from "../../utils/logger";

export const coverageCommand: BotCommand = {
  name: "coverage",
  description: "Get latest test coverage report",
  requiredRole: "viewer",
  aliases: ["cov"],

  async execute(params: CommandParams): Promise<CommandResponse> {
    try {
      const suite = params.args.get("suite") as string;
      const detailed = params.args.has("detailed");

      logger.info(`Fetching coverage report`);

      const coverageService = new CoverageService();
      const coverage = await coverageService.getLatestCoverage(suite);

      if (!coverage) {
        return {
          success: false,
          message: "No coverage data available",
          error: "Run tests first to generate coverage",
        };
      }

      // Format response
      let message = `📊 **Test Coverage Report**\n\n`;

      if (suite) {
        message += `Suite: **${suite}**\n\n`;
      }

      message += `**Overall Coverage:**\n`;
      message += `  Statements: ${coverage.statements.toFixed(1)}%\n`;
      message += `  Branches: ${coverage.branches.toFixed(1)}%\n`;
      message += `  Functions: ${coverage.functions.toFixed(1)}%\n`;
      message += `  Lines: ${coverage.lines.toFixed(1)}%\n`;

      // Add visual bar
      const avgCoverage =
        (coverage.statements +
          coverage.branches +
          coverage.functions +
          coverage.lines) /
        4;

      const bar = this.generateProgressBar(avgCoverage);
      message += `\n${bar} **${avgCoverage.toFixed(1)}%**\n`;

      // Add file-level detail if requested
      if (detailed && coverage.files && coverage.files.length > 0) {
        message += `\n**File Coverage:**\n`;

        // Sort files by coverage (lowest first)
        const sortedFiles = coverage.files
          .sort((a, b) => a.statements - b.statements)
          .slice(0, 10); // Top 10 lowest coverage files

        sortedFiles.forEach((file) => {
          const fileName = file.path.split("/").pop() || file.path;
          message += `  ${file.statements.toFixed(0)}% - ${fileName}\n`;
        });

        if (coverage.files.length > 10) {
          message += `  ... and ${coverage.files.length - 10} more files\n`;
        }
      }

      return {
        success: true,
        message,
        data: coverage,
      };
    } catch (error) {
      logger.error("Error executing coverage command:", error);
      return {
        success: false,
        message: "Failed to fetch coverage",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },

  // Helper to generate progress bar
  generateProgressBar(percentage: number): string {
    const filled = Math.round(percentage / 5);
    const empty = 20 - filled;
    return "█".repeat(filled) + "░".repeat(empty);
  },
};
