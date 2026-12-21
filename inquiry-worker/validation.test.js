import test from "node:test";
import assert from "node:assert/strict";
import { validateContact, validateInquiry } from "./validation.js";

test("normalizes Telegram, email and phone contacts", () => {
  for (const [input, value, type] of [
    [" @test_user ", "@test_user", "telegram"],
    ["test_user", "@test_user", "telegram"],
    ["https://t.me/test_user", "@test_user", "telegram"],
    ["Anna@Example.COM", "Anna@example.com", "email"],
    ["+7 (999) 123-45-67", "+79991234567", "phone"],
    ["8 999 123 45 67", "+79991234567", "phone"],
    ["0044 20 7946 0958", "+442079460958", "phone"]
  ]) assert.deepEqual(validateContact(input), { value, type });
});

test("explains invalid contacts", () => {
  for (const input of ["", "@семен", "@abc", "@bad-name", "a@b", "имя@example.com",
    "a..b@example.com", "a@-example.com", "+123", "9991234567", "t.me/+invite", "x".repeat(255)]) {
    assert.ok(validateContact(input).error, input);
  }
});

test("validates all fields independently", () => {
  assert.deepEqual(Object.keys(validateInquiry({}).errors), ["name", "message", "contact"]);
  assert.ok(validateInquiry({ name: "x".repeat(81), message: "x".repeat(2001), contact: "@test_user" }).errors.name);
  assert.ok(validateInquiry({ name: "Анна\nАдмин", message: "Вопрос", contact: "@test_user" }).errors.name);
  assert.deepEqual(validateInquiry({ name: " Анна ", message: " Вопрос ", contact: "@test_user" }).errors, {});
});
