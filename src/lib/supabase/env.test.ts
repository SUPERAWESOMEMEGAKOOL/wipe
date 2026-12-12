import { expect, test } from "vitest";
import { checkSupabaseUrl } from "./env";

test("a plain project URL is fine", () => {
  expect(checkSupabaseUrl("https://abcd.supabase.co")).toBeNull();
  expect(checkSupabaseUrl("https://abcd.supabase.co/")).toBeNull();
});

test("a URL with an extra path (like /rest/v1/) is rejected with a clear message", () => {
  expect(checkSupabaseUrl("https://abcd.supabase.co/rest/v1/")).toMatch(/must end at \.supabase\.co/);
});

test("a non-https URL is rejected", () => {
  expect(checkSupabaseUrl("abcd.supabase.co")).toMatch(/https:\/\//);
});
