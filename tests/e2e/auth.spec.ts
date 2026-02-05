// src/utils/parser.ts

export interface ParsedCommand {
  commandName: string;
  args: Map<string, string | boolean | number>;
}

/**
 * Parse command string into command name and arguments
 *
 * Examples:
 * "run-tests --suite=auth --env=staging"
 * "health-check --service=api"
 * "coverage --detailed"
 */
export function parseCommand(commandText: string): ParsedCommand {
  const parts = commandText.split(/\s+/);
  const commandName = parts[0];
  const args = new Map<string, string | boolean | number>();

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];

    if (part.startsWith("--")) {
      // Long option: --key=value or --key
      const optionMatch = part.match(/^--([^=]+)(?:=(.+))?$/);
      if (optionMatch) {
        const key = optionMatch[1];
        const value = optionMatch[2];

        if (value === undefined) {
          // Boolean flag
          args.set(key, true);
        } else {
          // Try to parse as number
          const numValue = parseFloat(value);
          if (!isNaN(numValue) && value === numValue.toString()) {
            args.set(key, numValue);
          } else {
            args.set(key, value);
          }
        }
      }
    } else if (part.startsWith("-")) {
      // Short option: -k value or -k
      const key = part.slice(1);

      if (i + 1 < parts.length && !parts[i + 1].startsWith("-")) {
        // Has value
        const value = parts[i + 1];
        const numValue = parseFloat(value);

        if (!isNaN(numValue) && value === numValue.toString()) {
          args.set(key, numValue);
        } else {
          args.set(key, value);
        }
        i++; // Skip next part
      } else {
        // Boolean flag
        args.set(key, true);
      }
    }
  }

  return { commandName, args };
}

/**
 * Format command response for display
 */
export function formatResponse(response: {
  success: boolean;
  message: string;
  error?: string;
}): string {
  let formatted = response.success ? "✅ " : "❌ ";
  formatted += response.message;

  if (response.error) {
    formatted += `\n\n**Error:** ${response.error}`;
  }

  return formatted;
}
