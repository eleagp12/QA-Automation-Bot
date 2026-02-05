export interface TestRunConfig {
  suite?: string;
  tags?: string[];
  environment: Environment;
  workers?: number;
  headed?: boolean;
  retries?: number;
  project?: string;
}

export interface TestRunResult {
  runId: string;
  suite: string;
  environment: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  results: TestResults;
  coverage?: CoverageReport;
  tests: TestCase[];
}

export interface TestResults {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  retried: number;
}

export interface TestCase {
  id: string;
  title: string;
  file: string;
  status: TestStatus;
  duration: number;
  errror?: string;
  retries: number;
  screenshot?: string[];
}

export type TestStatus = "passed" | "failed" | "skipped" | "flaky";
export type Environment = "dev" | "staging" | "prod";

export interface CoverageReport {
  statements: number;
  branches: number;
  functions: number;
  lines: number;
  files?: FileCoverage[];
}

export interface FileCoverage {
  path: string;
  statements: number;
  branches: number;
  functions: number;
  lines: number;
  uncoveredLines: number[];
}

export interface HealthCheckResulut {
  environment: string;
  timestamp: Date;
  overall: HealthStatus;
  services: ServiceHealth[];
}

export interface ServiceHealth {
  name: string;
  status: HealthStatus;
  responseTime?: number;
  url?: string;
  error?: string;
  metadata?: Record<string, any>;
}

export type HealthStatus = "healty" | "degraded" | "unhealthy";

export interface TestSuite {
  id: string;
  name: string;
  description: string;
  tests: string[];
  tags: string[];
}
