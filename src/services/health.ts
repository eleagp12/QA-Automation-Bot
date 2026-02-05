// src/services/health.ts

import {
  HealthCheckResult,
  HealthStatus,
  ServiceHealth,
} from "../types/test.types";
import axios from "axios";
import { logger } from "../utils/logger";
import { Pool } from "pg";
import { createClient } from "redis";

export class HealthCheckService {
  /**
   * Check health of all services in an environment
   */
  async checkHealth(
    environment: string,
    specificService?: string,
  ): Promise<HealthCheckResult> {
    logger.info(`Checking health for ${environment}`, { specificService });

    const services: ServiceHealth[] = [];

    // Define services to check
    const servicesToCheck = specificService
      ? [specificService]
      : ["api", "database", "redis", "auth"];

    // Check each service
    for (const service of servicesToCheck) {
      try {
        const health = await this.checkService(service, environment);
        services.push(health);
      } catch (error) {
        services.push({
          name: service,
          status: "unhealthy",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    // Determine overall health
    const overall = this.calculateOverallHealth(services);

    return {
      environment,
      timestamp: new Date(),
      overall,
      services,
    };
  }

  /**
   * Check individual service health
   */
  private async checkService(
    service: string,
    environment: string,
  ): Promise<ServiceHealth> {
    switch (service) {
      case "api":
        return this.checkApi(environment);
      case "database":
        return this.checkDatabase(environment);
      case "redis":
        return this.checkRedis(environment);
      case "auth":
        return this.checkAuthService(environment);
      default:
        throw new Error(`Unknown service: ${service}`);
    }
  }

  /**
   * Check API health
   */
  private async checkApi(environment: string): Promise<ServiceHealth> {
    const url = this.getApiUrl(environment);
    const healthEndpoint = `${url}/health`;

    try {
      const startTime = Date.now();
      const response = await axios.get(healthEndpoint, {
        timeout: 5000,
        validateStatus: () => true,
      });
      const responseTime = Date.now() - startTime;

      if (response.status === 200) {
        return {
          name: "API",
          status: responseTime > 1000 ? "degraded" : "healthy",
          responseTime,
          url: healthEndpoint,
          metadata: response.data,
        };
      } else {
        return {
          name: "API",
          status: "unhealthy",
          responseTime,
          url: healthEndpoint,
          error: `HTTP ${response.status}`,
        };
      }
    } catch (error) {
      return {
        name: "API",
        status: "unhealthy",
        url: healthEndpoint,
        error: error instanceof Error ? error.message : "Connection failed",
      };
    }
  }

  /**
   * Check database health
   */
  private async checkDatabase(environment: string): Promise<ServiceHealth> {
    try {
      const pool = new Pool({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || "5432"),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        connectionTimeoutMillis: 5000,
      });

      const startTime = Date.now();
      const result = await pool.query("SELECT version()");
      const responseTime = Date.now() - startTime;

      await pool.end();

      return {
        name: "Database",
        status: responseTime > 500 ? "degraded" : "healthy",
        responseTime,
        metadata: {
          version: result.rows[0].version,
        },
      };
    } catch (error) {
      return {
        name: "Database",
        status: "unhealthy",
        error: error instanceof Error ? error.message : "Connection failed",
      };
    }
  }

  /**
   * Check Redis health
   */
  private async checkRedis(environment: string): Promise<ServiceHealth> {
    try {
      const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
      const client = createClient({ url: redisUrl });

      await client.connect();

      const startTime = Date.now();
      await client.ping();
      const responseTime = Date.now() - startTime;

      const info = await client.info();
      await client.quit();

      return {
        name: "Redis",
        status: responseTime > 100 ? "degraded" : "healthy",
        responseTime,
        metadata: {
          version: this.parseRedisVersion(info),
        },
      };
    } catch (error) {
      return {
        name: "Redis",
        status: "unhealthy",
        error: error instanceof Error ? error.message : "Connection failed",
      };
    }
  }

  /**
   * Check auth service health
   */
  private async checkAuthService(environment: string): Promise<ServiceHealth> {
    const url = this.getApiUrl(environment);
    const authEndpoint = `${url}/auth/health`;

    try {
      const startTime = Date.now();
      const response = await axios.get(authEndpoint, {
        timeout: 5000,
        validateStatus: () => true,
      });
      const responseTime = Date.now() - startTime;

      return {
        name: "Auth Service",
        status:
          response.status === 200 && responseTime < 1000
            ? "healthy"
            : "degraded",
        responseTime,
        url: authEndpoint,
      };
    } catch (error) {
      return {
        name: "Auth Service",
        status: "unhealthy",
        url: authEndpoint,
        error: error instanceof Error ? error.message : "Connection failed",
      };
    }
  }

  /**
   * Calculate overall health status
   */
  private calculateOverallHealth(services: ServiceHealth[]): HealthStatus {
    const unhealthyCount = services.filter(
      (s) => s.status === "unhealthy",
    ).length;
    const degradedCount = services.filter(
      (s) => s.status === "degraded",
    ).length;

    if (unhealthyCount > services.length / 2) {
      return "unhealthy";
    } else if (unhealthyCount > 0 || degradedCount > 0) {
      return "degraded";
    } else {
      return "healthy";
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
   * Parse Redis version from info string
   */
  private parseRedisVersion(info: string): string {
    const match = info.match(/redis_version:([^\r\n]+)/);
    return match ? match[1] : "unknown";
  }
}
