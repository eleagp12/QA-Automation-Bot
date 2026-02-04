# 🤖 QA Automation Bot

A production-ready QA automation bot for test execution, reporting, and environment health monitoring. Built with TypeScript, Playwright, and modern DevOps practices.

## 🎯 Features

### Core Commands
- `/run-tests` - Trigger Playwright test execution with filtering options
- `/coverage` - Get latest test coverage summary
- `/health-check` - Verify environment readiness (API, DB, services)
- `/test-status` - Check running test status
- `/cancel-tests` - Cancel running tests

### Advanced Capabilities
- ✅ Parallel test execution
- ✅ Automatic retries for flaky tests
- ✅ Environment-specific configs (dev/staging/prod)
- ✅ Structured JSON test results
- ✅ Role-based command authorization
- ✅ CI/CD integration (GitHub Actions)
- ✅ Webhook support for notifications
- ✅ Real-time test progress updates

## 🏗️ Architecture

```
qa-automation-bot/
├── src/
│   ├── bot/
│   │   ├── commands/           # Command handlers
│   │   │   ├── run-tests.ts
│   │   │   ├── coverage.ts
│   │   │   ├── health-check.ts
│   │   │   └── test-status.ts
│   │   ├── middleware/         # Auth, validation, logging
│   │   │   ├── auth.ts
│   │   │   ├── validator.ts
│   │   │   └── logger.ts
│   │   └── bot.ts             # Main bot orchestrator
│   ├── services/
│   │   ├── test-runner.ts     # Playwright test execution
│   │   ├── coverage.ts        # Coverage analysis
│   │   ├── health.ts          # Health check service
│   │   ├── reporter.ts        # Test reporting
│   │   └── webhook.ts         # Webhook notifications
│   ├── integrations/
│   │   ├── ci/                # CI/CD integrations
│   │   │   └── github-actions.ts
│   │   └── messaging/         # Messaging platforms
│   │       ├── slack.ts
│   │       └── discord.ts
│   ├── config/
│   │   ├── environments.ts    # Environment configs
│   │   ├── test-suites.ts     # Test suite definitions
│   │   └── permissions.ts     # Role-based access
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── parser.ts
│   │   └── formatter.ts
│   └── types/
│       ├── bot.types.ts
│       ├── test.types.ts
│       └── config.types.ts
├── tests/
│   ├── e2e/                   # Playwright E2E tests
│   │   ├── auth.spec.ts
│   │   ├── transfers.spec.ts
│   │   └── loans.spec.ts
│   ├── unit/                  # Unit tests for bot
│   │   ├── commands/
│   │   └── services/
│   └── integration/           # Integration tests
│       └── bot.test.ts
├── .github/
│   └── workflows/
│       ├── ci.yml            # Main CI pipeline
│       └── bot-trigger.yml   # Bot-triggered tests
├── config/
│   ├── playwright.config.ts
│   └── jest.config.ts
├── reports/                   # Test reports output
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Access to test environment

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/qa-automation-bot.git
cd qa-automation-bot

# Install dependencies
npm install

# Install Playwright browsers
npx playwright install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
```

### Environment Variables

```env
# Bot Configuration
BOT_TOKEN=your_bot_token_here
BOT_PREFIX=/
ADMIN_USERS=user1,user2,admin

# Environment
NODE_ENV=development
TARGET_ENV=staging
API_BASE_URL=https://api.staging.example.com

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=test_db
DB_USER=test_user
DB_PASSWORD=test_password

# CI/CD
GITHUB_TOKEN=ghp_xxx
WEBHOOK_SECRET=your_webhook_secret

# Messaging
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/xxx
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/xxx

# Test Configuration
HEADLESS=true
PARALLEL_WORKERS=4
TEST_TIMEOUT=30000
RETRY_COUNT=2
```

## 📖 Usage

### Command Reference

#### `/run-tests`
Run automated tests with optional filters.

```bash
# Run all tests
/run-tests

# Run specific suite
/run-tests --suite=auth

# Run with tag filter
/run-tests --tags=@smoke

# Run on specific environment
/run-tests --env=staging

# Run with custom workers
/run-tests --workers=8
```

**Options:**
- `--suite` - Test suite name (auth, transfers, loans, all)
- `--tags` - Test tags to filter (@smoke, @regression, @critical)
- `--env` - Target environment (dev, staging, prod)
- `--workers` - Number of parallel workers (default: 4)
- `--headed` - Run in headed mode (for debugging)

#### `/coverage`
Get test coverage summary.

```bash
# Latest coverage
/coverage

# Coverage for specific suite
/coverage --suite=auth

# Detailed coverage report
/coverage --detailed
```

#### `/health-check`
Verify environment health.

```bash
# Check all services
/health-check

# Check specific service
/health-check --service=api
/health-check --service=database

# Check specific environment
/health-check --env=staging
```

#### `/test-status`
Check status of running tests.

```bash
# Current test run status
/test-status

# Status of specific run
/test-status --run-id=abc123
```

#### `/cancel-tests`
Cancel running tests (admin only).

```bash
# Cancel current run
/cancel-tests

# Cancel specific run
/cancel-tests --run-id=abc123
```

### Response Examples

**Successful Test Run:**
```
✅ Test Run Complete

Suite: auth
Environment: staging
Duration: 2m 34s

Results:
  ✅ Passed: 24
  ❌ Failed: 0
  ⚠️  Skipped: 2
  🔄 Retried: 1

Coverage: 87%

📊 Full Report: https://reports.example.com/run/abc123
```

**Health Check:**
```
🏥 Environment Health Check

Environment: staging
Status: ✅ Healthy

Services:
  ✅ API (200ms) - https://api.staging.example.com
  ✅ Database (45ms) - PostgreSQL 14.5
  ✅ Redis (12ms) - v7.0.5
  ⚠️  Auth Service (1200ms) - Slow response

Overall: 3/4 services healthy
```

## 🔧 Development

### Running Locally

```bash
# Start the bot in development mode
npm run dev

# Run unit tests
npm test

# Run E2E tests
npm run test:e2e

# Generate coverage
npm run coverage

# Lint code
npm run lint

# Format code
npm run format
```

### Running Tests

```bash
# Run all Playwright tests
npx playwright test

# Run specific test file
npx playwright test tests/e2e/auth.spec.ts

# Run in headed mode
npx playwright test --headed

# Run in debug mode
npx playwright test --debug

# Generate HTML report
npx playwright show-report
```

## 🔐 Security & Permissions

### Role-Based Access Control

The bot implements role-based permissions:

- **Admin**: Full access to all commands
- **Developer**: Can run tests and check status
- **Viewer**: Read-only access (status, reports)

Configure in `.env`:
```env
ADMIN_USERS=alice,bob
DEVELOPER_USERS=charlie,david
```

### Command Authorization

```typescript
// Example: Admin-only command
@RequireRole('admin')
async cancelTests(params: CancelTestsParams) {
  // Only admins can execute this
}
```

## 🚀 CI/CD Integration

### GitHub Actions

The bot integrates with GitHub Actions for automated testing:

```yaml
# .github/workflows/ci.yml
name: CI Tests

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm test
      - run: npm run test:e2e
      
      # Send results to bot
      - name: Notify Bot
        if: always()
        run: |
          curl -X POST ${{ secrets.BOT_WEBHOOK_URL }} \
            -H "Content-Type: application/json" \
            -d @test-results.json
```

### Webhook Integration

Set up webhooks to trigger tests on events:

```bash
POST /webhook/trigger
Content-Type: application/json

{
  "event": "deployment",
  "environment": "staging",
  "suite": "smoke",
  "triggered_by": "github-actions"
}
```

## 📊 Test Reports

The bot generates comprehensive test reports:

### JSON Format
```json
{
  "runId": "abc123",
  "suite": "auth",
  "environment": "staging",
  "startTime": "2024-02-04T10:00:00Z",
  "endTime": "2024-02-04T10:02:34Z",
  "duration": 154000,
  "results": {
    "total": 26,
    "passed": 24,
    "failed": 0,
    "skipped": 2,
    "retried": 1
  },
  "coverage": {
    "statements": 87.5,
    "branches": 82.3,
    "functions": 90.1,
    "lines": 86.8
  },
  "tests": [...]
}
```

## 🎯 Best Practices

### Test Organization
- Use descriptive test names
- Group related tests in suites
- Tag tests appropriately (@smoke, @regression, @critical)
- Keep tests independent and idempotent

### Handling Flaky Tests
- Automatic retries (configured in playwright.config.ts)
- Test isolation (fresh context per test)
- Proper waits (avoid hardcoded sleeps)
- Screenshot on failure for debugging

### Performance
- Parallel execution (default: 4 workers)
- Reuse authentication state
- Use API calls for setup when possible
- Skip unnecessary UI interactions

## 🐛 Troubleshooting

### Common Issues

**Bot not responding:**
```bash
# Check bot status
npm run status

# View logs
npm run logs

# Restart bot
npm run restart
```

**Tests failing locally:**
```bash
# Update browsers
npx playwright install

# Clear test data
npm run clean

# Run in headed mode to debug
npx playwright test --headed --debug
```

**Coverage not generating:**
```bash
# Ensure coverage is enabled
npm run test:coverage

# Check playwright.config.ts for coverage settings
```

## 📚 Additional Resources

- [Playwright Documentation](https://playwright.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Jest Testing Guide](https://jestjs.io/docs/getting-started)
- [GitHub Actions Docs](https://docs.github.com/en/actions)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 👥 Authors

Built with ❤️ by your QA/SDET team

---

**Need help?** Open an issue or contact the team on Slack: #qa-automation