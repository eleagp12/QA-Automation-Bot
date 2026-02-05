// src/services/coverage.ts

import { CoverageReport, FileCoverage } from "../types/test.types";
import { logger } from "../utils/logger";
import fs from "fs/promises";
import path from "path";

export class CoverageService {
  /**
   * Get latest coverage report
   */
  async getLatestCoverage(suite?: string): Promise<CoverageReport | null> {
    try {
      const coveragePath = path.join(
        process.cwd(),
        "coverage",
        "coverage-summary.json",
      );

      // Check if coverage file exists
      try {
        await fs.access(coveragePath);
      } catch {
        logger.warn("No coverage data found");
        return null;
      }

      const coverageData = await fs.readFile(coveragePath, "utf-8");
      const coverage = JSON.parse(coverageData);

      // Parse coverage data
      const total = coverage.total;

      if (!total) {
        return null;
      }

      const report: CoverageReport = {
        statements: total.statements.pct,
        branches: total.branches.pct,
        functions: total.functions.pct,
        lines: total.lines.pct,
        files: [],
      };

      // Add file-level coverage
      for (const [filePath, fileData] of Object.entries(coverage)) {
        if (filePath === "total") continue;

        const data = fileData as any;
        report.files?.push({
          path: filePath,
          statements: data.statements.pct,
          branches: data.branches.pct,
          functions: data.functions.pct,
          lines: data.lines.pct,
          uncoveredLines: this.getUncoveredLines(data),
        });
      }

      return report;
    } catch (error) {
      logger.error("Failed to get coverage:", error);
      return null;
    }
  }

  /**
   * Get uncovered line numbers
   */
  private getUncoveredLines(fileData: any): number[] {
    const uncovered: number[] = [];

    if (fileData.statementMap && fileData.s) {
      for (const [key, value] of Object.entries(fileData.s)) {
        if (value === 0) {
          const statement = fileData.statementMap[key];
          if (statement?.start?.line) {
            uncovered.push(statement.start.line);
          }
        }
      }
    }

    return uncovered.sort((a, b) => a - b);
  }

  /**
   * Check if coverage meets thresholds
   */
  checkThresholds(
    coverage: CoverageReport,
    thresholds: CoverageReport,
  ): boolean {
    return (
      coverage.statements >= thresholds.statements &&
      coverage.branches >= thresholds.branches &&
      coverage.functions >= thresholds.functions &&
      coverage.lines >= thresholds.lines
    );
  }

  /**
   * Generate coverage badge URL
   */
  generateBadgeUrl(coverage: CoverageReport): string {
    const avgCoverage =
      (coverage.statements +
        coverage.branches +
        coverage.functions +
        coverage.lines) /
      4;

    const color = this.getCoverageColor(avgCoverage);

    return `https://img.shields.io/badge/coverage-${avgCoverage.toFixed(0)}%25-${color}`;
  }

  /**
   * Get badge color based on coverage percentage
   */
  private getCoverageColor(percentage: number): string {
    if (percentage >= 80) return "brightgreen";
    if (percentage >= 60) return "yellow";
    if (percentage >= 40) return "orange";
    return "red";
  }
}
