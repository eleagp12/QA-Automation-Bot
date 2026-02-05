// src/bot/commands/health-check.ts

import {
  BotCommand,
  CommandParams,
  CommandResponse,
} from "../../types/bot.types";
import { HealthCheckService } from "../../services/health";
import { logger } from "../../utils/logger";

export const healthCheckCommand: BotCommand = {
  name: "health-check",
  description: "Check environment health status",
  requiredRole: "developer",
  aliases: ["health", "status"],

  async execute(params: CommandParams): Promise<CommandResponse> {
    try {
      const environment = (params.args.get("env") as any) || "staging";
      const service = params.args.get("service") as string;

      logger.info(`Running health check for ${environment}`);

      const healthService = new HealthCheckService();
      const result = await healthService.checkHealth(environment, service);

      // Format response
      const statusEmoji = {
        healthy: "✅",
        degraded: "⚠️",
        unhealthy: "❌",
      };

      let message = `🏥 **Environment Health Check**\n\n`;
      message += `Environment: **${result.environment}**\n`;
      message += `Status: ${statusEmoji[result.overall]} **${result.overall.toUpperCase()}**\n\n`;
      message += `**Services:**\n`;

      result.services.forEach((svc) => {
        message += `${statusEmoji[svc.status]} **${svc.name}**`;
        if (svc.responseTime) {
          message += ` (${svc.responseTime}ms)`;
        }
        if (svc.url) {
          message += ` - ${svc.url}`;
        }
        if (svc.error) {
          message += `\n  Error: ${svc.error}`;
        }
        message += "\n";
      });

      const healthyCount = result.services.filter(
        (s) => s.status === "healthy",
      ).length;
      message += `\n**Overall:** ${healthyCount}/${result.services.length} services healthy`;

      return {
        success: result.overall !== "unhealthy",
        message,
        data: result,
      };
    } catch (error) {
      logger.error("Error executing health-check command:", error);
      return {
        success: false,
        message: "Health check failed",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
};
