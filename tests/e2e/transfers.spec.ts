// tests/e2e/transfers.spec.ts

import { test, expect } from "@playwright/test";

test.describe("Money Transfers @transfers @critical", () => {
  const baseURL = process.env.API_BASE_URL || "http://localhost:3000";
  let token: string;
  let accountId: string;

  test.beforeAll(async ({ request }) => {
    // Login
    const loginRes = await request.post(`${baseURL}/auth/login`, {
      data: {
        username: process.env.TEST_USER_USERNAME || "testuser",
        pin: process.env.TEST_USER_PIN || "testpin",
      },
    });

    const loginData = await loginRes.json();
    token = loginData.token;

    // Get account
    const accountRes = await request.get(
      `${baseURL}/accounts/user/${loginData.userId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );

    const accountData = await accountRes.json();
    accountId = accountData.id;
  });

  test("should successfully transfer money to valid receiver @smoke", async ({
    request,
  }) => {
    const response = await request.post(
      `${baseURL}/accounts/${accountId}/transfer`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          toUsername: process.env.TEST_RECEIVER_USERNAME || "receiver",
          amount: 10,
        },
      },
    );

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.message).toBe("Transfer completed");
  });

  test("should reject transfer with insufficient funds @negative", async ({
    request,
  }) => {
    const response = await request.post(
      `${baseURL}/accounts/${accountId}/transfer`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          toUsername: "receiver",
          amount: 99999999, // Way more than balance
        },
      },
    );

    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Insufficient funds");
  });

  test("should reject transfer to non-existent user @negative", async ({
    request,
  }) => {
    const response = await request.post(
      `${baseURL}/accounts/${accountId}/transfer`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          toUsername: "nonexistentuser99999",
          amount: 10,
        },
      },
    );

    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Receiver not found");
  });

  test("should reject transfer to same account @negative", async ({
    request,
  }) => {
    const response = await request.post(
      `${baseURL}/accounts/${accountId}/transfer`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          toUsername: process.env.TEST_USER_USERNAME || "testuser",
          amount: 10,
        },
      },
    );

    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Cannot transfer to same account");
  });

  test("should reject transfer with zero amount @negative", async ({
    request,
  }) => {
    const response = await request.post(
      `${baseURL}/accounts/${accountId}/transfer`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          toUsername: "receiver",
          amount: 0,
        },
      },
    );

    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Invalid transfer data");
  });

  test("should reject transfer with negative amount @negative", async ({
    request,
  }) => {
    const response = await request.post(
      `${baseURL}/accounts/${accountId}/transfer`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          toUsername: "receiver",
          amount: -50,
        },
      },
    );

    expect(response.status()).toBe(400);
  });
});

test.describe("Transfer Authorization @transfers", () => {
  const baseURL = process.env.API_BASE_URL || "http://localhost:3000";

  test("should reject unauthorized transfer attempt @negative", async ({
    request,
  }) => {
    const response = await request.post(`${baseURL}/accounts/1/transfer`, {
      data: {
        toUsername: "receiver",
        amount: 10,
      },
      // No auth header
    });

    expect(response.status()).toBe(401);
  });

  test("should reject transfer from another user account @negative", async ({
    request,
  }) => {
    // Login as user 1
    const login1 = await request.post(`${baseURL}/auth/login`, {
      data: {
        username: "user1",
        pin: "pin1",
      },
    });

    const data1 = await login1.json();

    // Try to transfer from user 2's account
    const response = await request.post(`${baseURL}/accounts/999/transfer`, {
      headers: { Authorization: `Bearer ${data1.token}` },
      data: {
        toUsername: "receiver",
        amount: 10,
      },
    });

    expect(response.status()).toBe(403);
    const data = await response.json();
    expect(data.error).toBe("Forbidden");
  });
});
