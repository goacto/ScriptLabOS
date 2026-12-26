"use client";

/**
 * Usage ping is stripped from page load. The SI Agent Space endpoint currently
 * fails, and a first visit must not log a console error or a failed request.
 */
export default function UsagePing() {
  return null;
}
