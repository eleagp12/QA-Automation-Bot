// src/bot/bot.ts

import {
  BotCommand,
  CommandParams,
  CommandResponse,
  BotUser,
  BotConfig,
} from "../types/bot.types";
import { logger } from "../utils/logger";
import { parseCommand } from "../utils/parser";

export class QABot {
  private commands: Map<string, BotCommand> = new Map();
  private config: BotConfig;

  constructor(config: BotConfig) {
    this.config = config;
  }

  //Register a command with the bot
  registerCommand(command: BotCommand): void {
    this.commands.set(command.name, command);

    // Register aliases
    if (command.aliases) {
      command.aliases.forEach((alias) => {
        this.commands.set(alias, command);
      });
    }

    logger.info(`Registered command: ${command.name}`);
  }

  //Process incoming command
  async processCommand(
    rawCommand: string,
    user: BotUser,
  ): Promise<CommandResponse> {
    try {
      // Remove prefix
      if (!rawCommand.startsWith(this.config.prefix)) {
        return {
          success: false,
          message: "Invalid command format",
          error: `Commands must start with ${this.config.prefix}`,
        };
      }

      const commandText = rawCommand.slice(this.config.prefix.length).trim();

      // Parse command
      const { commandName, args } = parseCommand(commandText);

      // Find command
      const command = this.commands.get(commandName);
      if (!command) {
        return {
          success: false,
          message: `Unknown command: ${commandName}`,
          error: `Available commands: ${Array.from(this.commands.keys()).join(", ")}`,
        };
      }

      // Check permissions
      if (
        command.requiredRole &&
        !this.hasPermission(user, command.requiredRole)
      ) {
        return {
          success: false,
          message: "Permission denied",
          error: `This command requires ${command.requiredRole} role`,
        };
      }

      // Execute command
      logger.info(`Executing command: ${commandName} by ${user.username}`);
      const params: CommandParams = { args, user, rawCommand };
      const response = await command.execute(params);

      logger.info(
        `Command ${commandName} completed: ${response.success ? "success" : "failed"}`,
      );
      return response;
    } catch (error) {
      logger.error("Error processing command:", error);
      return {
        success: false,
        message: "Internal error",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  //Check if user has required permission

  private hasPermission(user: BotUser, requiredRole: string): boolean {
    const roleHierarchy = { admin: 3, developer: 2, viewer: 1 };
    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel =
      roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;

    return userLevel >= requiredLevel;
  }

  // Get list of available commands for user

  getAvailableCommands(user: BotUser): BotCommand[] {
    return Array.from(this.commands.values())
      .filter(
        (cmd) =>
          !cmd.requiredRole || this.hasPermission(user, cmd.requiredRole),
      )
      .filter(
        (cmd, index, self) =>
          index === self.findIndex((c) => c.name === cmd.name),
      );
  }

  //Get help text

  getHelp(user: BotUser): string {
    const commands = this.getAvailableCommands(user);

    let help = "🤖 **QA Automation Bot - Available Commands**\n\n";

    commands.forEach((cmd) => {
      help += `**${this.config.prefix}${cmd.name}**\n`;
      help += `  ${cmd.description}\n`;
      if (cmd.aliases && cmd.aliases.length > 0) {
        help += `  Aliases: ${cmd.aliases.map((a) => this.config.prefix + a).join(", ")}\n`;
      }
      help += "\n";
    });

    return help;
  }
}
