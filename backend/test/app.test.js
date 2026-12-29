import test, { after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { app } from "../src/app.js";
import { allow } from "../src/middleware/auth.js";
import { publicUser } from "../src/models/userModel.js";
import { pool } from "../src/config/db.js";
import { optionalPhoneSchema, phoneSchema, strongPassword, todayIso } from "../src/utils/validation.js";

after(() => pool.end());

test("health endpoint responds without exposing infrastructure details", async () => {
  const server = app.listen(0);
  await once(server, "listening");
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  } finally {
    server.close();
  }
});

test("role middleware rejects a role outside the allow-list", () => {
  const middleware = allow("admin");
  let received;
  middleware({ user: { role: "donor" } }, {}, (error) => {
    received = error;
  });
  assert.equal(received.status, 403);
});

for (const role of ["admin", "teacher", "student", "parent", "donor"]) {
  test(`role middleware permits ${role} when explicitly allowed`, () => {
    let error = "not-called";
    allow(role)({ user: { role } }, {}, (received) => {
      error = received;
    });
    assert.equal(error, undefined);
  });
}

test("public user serializer never includes password hashes", () => {
  const result = publicUser({
    public_id: "abc",
    name: "A User",
    email: "a@example.com",
    role: "parent",
    password_hash: "secret",
    verified: 1,
  });
  assert.equal(result.uid, "abc");
  assert.equal(result.verified, true);
  assert.equal("password_hash" in result, false);
});

test("strong password policy rejects weak passwords and accepts compliant passwords", () => {
  assert.equal(strongPassword.safeParse("password").success, false);
  assert.equal(strongPassword.safeParse("Secure@123").success, true);
});

test("phone policy accepts exactly 11 digits and rejects letters, symbols, and wrong lengths", () => {
  assert.equal(phoneSchema.safeParse("03001234567").success, true);
  assert.equal(phoneSchema.safeParse("0300-1234567").success, false);
  assert.equal(phoneSchema.safeParse("0300ABC4567").success, false);
  assert.equal(phoneSchema.safeParse("3001234567").success, false);
  assert.equal(phoneSchema.safeParse("04001234567").success, false);
  assert.equal(optionalPhoneSchema.safeParse("").success, true);
});

test("Pakistan-local current date uses ISO format", () => {
  assert.match(todayIso(), /^\d{4}-\d{2}-\d{2}$/);
});
