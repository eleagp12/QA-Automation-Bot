// src/types/bot.types.ts

export interface BotCommand {
  name: string;
  description: string;
  execute: (params: CommandParams) => Promise<CommandResponse>;
  requiredRole?: UserRole;
  aliases?: string[];
}

export interface CommandParams {
  args: Map<string, string | boolean | number>;
  user: BotUser;
  rawCommand: string;
}

export interface CommandResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export interface BotUser {
  id: string;
  username: string;
  role: UserRole;
}

export type UserRole = "admin" | "developer" | "viewer";

export interface BotConfig {
  prefix: string;
  adminUsers: string[];
  developerUsers: string[];
  webhookUrl?: string;
  webhookSecret?: string;
}
