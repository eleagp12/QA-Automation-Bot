// src/services/test-runner.ts

import { TestRunConfig, TestRunResult, TestStatus } from "../types/test.types";
import { BotUser } from "../types/bot.types";
import { exec } from "child_process";
import { promisify } from "util";
import { randomUUID } from "crypto";
import { logger } from "../utils/logger";
import fs from "fs/promises";
import path from "path";

const execAsync = promisify(exec);

export class TestRunnerService {
  private activeRuns: Map<string, TestRunResult> = new Map();

  /**
   * Start a test run
   */
  async startTestRun(config: TestRunConfig, user: BotUser): Promise<string> {
    const runId = randomUUID();

    logger.info(`Starting test run ${runId}`, { config, user: user.username });

    // Initialize run result
    const runResult: TestRunResult = {
      runId,
      suite: config.suite || "all",
      environment: config.environment,
      startTime: new Date(),
      endTime: new Date(),
      duration: 0,
      results: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        retried: 0,
      },
      tests: [],
    };

    this.activeRuns.set(runId, runResult);

    // Execute tests asynchronously
    this.executeTests(runId, config).catch((error) => {
      logger.error(`Test run ${runId} failed:`, error);
    });

    return runId;
  }

  /**
   * Execute Playwright tests
   */
  private async executeTests(
    runId: string,
    config: TestRunConfig,
  ): Promise<void> {
    try {
      // Build Playwright command
      let command = "npx playwright test";

      // Add filters
      if (config.suite && config.suite !== "all") {
        command += ` tests/e2e/${config.suite}.spec.ts`;
      }

      if (config.tags && config.tags.length > 0) {
        command += ` --grep="${config.tags.join("|")}"`;
      }

      if (config.project) {
        command += ` --project=${config.project}`;
      }

      // Add configuration
      if (config.workers) {
        command += ` --workers=${config.workers}`;
      }

      if (config.headed) {
        command += " --headed";
      }

      if (config.retries !== undefined) {
        command += ` --retries=${config.retries}`;
      }

      // Set environment
      const env = {
        ...process.env,
        TARGET_ENV: config.environment,
        API_BASE_URL: this.getApiUrl(config.environment),
      };

      logger.info(`Executing command: ${command}`);

      const startTime = Date.now();

      // Execute tests
      try {
        await execAsync(command, { env, maxBuffer: 10 * 1024 * 1024 });
      } catch (error) {
        // Playwright returns non-zero exit code if tests fail
        logger.warn(`Tests completed with failures for run ${runId}`);
      }

      const duration = Date.now() - startTime;

      // Parse results
      const results = await this.parseTestResults(runId);

      // Update run result
      const runResult = this.activeRuns.get(runId);
      if (runResult) {
        runResult.endTime = new Date();
        runResult.duration = duration;
        runResult.results = results.results;
        runResult.tests = results.tests;
        runResult.coverage = await this.getCoverageData();
      }

      logger.info(`Test run ${runId} completed`, {
        duration,
        results: results.results,
      });
    } catch (error) {
      logger.error(`Test execution failed for run ${runId}:`, error);
      throw error;
    }
  }

  /**
   * Parse Playwright test results from JSON report
   */
  private async parseTestResults(
    runId: string,
  ): Promise<Pick<TestRunResult, "results" | "tests">> {
    try {
      const reportPath = path.join(
        process.cwd(),
        "reports",
        "test-results.json",
      );
      const reportData = await fs.readFile(reportPath, "utf-8");
      const report = JSON.parse(reportData);

      const results = {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        retried: 0,
      };

      const tests = [];

      // Parse Playwright report format
      for (const suite of report.suites || []) {
        for (const spec of suite.specs || []) {
          for (const test of spec.tests || []) {
            results.total++;

            const status = this.mapPlaywrightStatus(test.status);
            results[status]++;

            if (test.results.length > 1) {
              results.retried++;
            }

            tests.push({
              id: test.testId || randomUUID(),
              title: spec.title,
              file: spec.file,
              status,
              duration: test.results[0]?.duration || 0,
              error: test.results[0]?.error?.message,
              retries: test.results.length - 1,
              screenshots: test.results
                .filter((r: any) => r.attachments)
                .flatMap((r: any) => r.attachments)
                .filter((a: any) => a.contentType.startsWith("image"))
                .map((a: any) => a.path),
            });
          }
        }
      }

      return { results, tests };
    } catch (error) {
      logger.error("Failed to parse test results:", error);
      return {
        results: { total: 0, passed: 0, failed: 0, skipped: 0, retried: 0 },
        tests: [],
      };
    }
  }

  /**
   * Map Playwright status to our status
   */
  private mapPlaywrightStatus(status: string): TestStatus {
    switch (status) {
      case "passed":
        return "passed";
      case "failed":
        return "failed";
      case "skipped":
        return "skipped";
      case "timedOut":
        return "failed";
      case "interrupted":
        return "skipped";
      default:
        return "failed";
    }
  }

  /**
   * Get API URL for environment
   */
  private getApiUrl(environment: string): string {
    const urls = {
      dev: process.env.API_BASE_URL_DEV || "http://localhost:3000",
      staging:
        process.env.API_BASE_URL_STAGING || "https://api.staging.example.com",
      prod: process.env.API_BASE_URL_PROD || "https://api.example.com",
    };

    return urls[environment as keyof typeof urls] || urls.staging;
  }

  /**
   * Get coverage data
   */
  private async getCoverageData(): Promise<any> {
    try {
      const coveragePath = path.join(
        process.cwd(),
        "coverage",
        "coverage-summary.json",
      );
      const coverageData = await fs.readFile(coveragePath, "utf-8");
      return JSON.parse(coverageData);
    } catch {
      return null;
    }
  }

  /**
   * Get test run status
   */
  getTestRun(runId: string): TestRunResult | undefined {
    return this.activeRuns.get(runId);
  }

  /**
   * Cancel test run
   */
  async cancelTestRun(runId: string): Promise<boolean> {
    // In a real implementation, you'd track the process and kill it
    const run = this.activeRuns.get(runId);
    if (run) {
      logger.info(`Cancelling test run ${runId}`);
      this.activeRuns.delete(runId);
      return true;
    }
    return false;
  }
}
