const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { app } = require("../app");

test("Auth Testcase: GET / returns Success", async () => {
  const res = await request(app).get("/");
  assert.equal(res.status, 200);
  assert.equal(res.text, "Success");
});

test("Auth Testcase: POST /api/auth/user/login with invalid or missing credentials", async () => {
  const missingRes = await request(app)
    .post("/api/auth/user/login")
    .send({ emailPhone: "", password: "" });
  assert.equal(missingRes.status, 400);
  assert.equal(missingRes.body.message, "Provide all Credentials");

  const invalidRes = await request(app)
    .post("/api/auth/user/login")
    .send({ emailPhone: "invalid@invalid.net", password: "abracadabra" });
  assert.equal(invalidRes.status, 401);
  assert.ok(
    ["Invalid Credentials1", "Invalid Credentials2"].includes(invalidRes.body.message)
  );
});
