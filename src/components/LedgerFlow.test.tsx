import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LedgerFlow } from "./LedgerFlow";
import { ledgerSignIn } from "@/lib/seeds-key/ledger";
import type { FullManifest, HandoffResult } from "@/lib/seeds-key/manifest";
vi.mock("@/lib/seeds-key/ledger", () => ({
  DEFAULT_LEDGER_PATH: "m/44'/60'/0'/0/0",
  explainLedgerError: (e: Error) => e.message,
  ledgerCapabilities: () => ({ hid: true, ble: false }),
  prepareLedger: vi.fn().mockResolvedValue({}),
  ledgerSignIn: vi.fn(),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("withdraws Cancel at sending and keeps the held result", async () => {
  let sending = () => {};
  let finish: (r: HandoffResult) => void = () => {};
  vi.mocked(ledgerSignIn).mockImplementation(
    (_m, _sdk, _kind, _path, _step, _id, _signal, onSending) => {
      sending = onSending ?? sending;
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
  );
  const done = vi.fn();
  render(
    <LedgerFlow
      manifest={{} as FullManifest}
      onDone={done}
      onIdentity={vi.fn()}
      disabled={false}
      onBusy={vi.fn()}
    />,
  );
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "Ledger USB" }));
  expect(screen.getByRole("button", { name: "Cancel Ledger connection" })).toBeEnabled();
  act(() => sending());
  expect(screen.queryByRole("button", { name: "Cancel Ledger connection" })).toBeNull();
  expect(screen.getByRole("status")).toHaveTextContent("Sending your sign-in to Seeds");
  const result: HandoffResult = { signedIn: false, needsConfirm: true, pocket: 1106 };
  await act(async () => finish(result));
  expect(done).toHaveBeenCalledWith(result);
});
it("Cancel before sending aborts without reporting success", async () => {
  let signal: AbortSignal | undefined;
  vi.mocked(ledgerSignIn).mockImplementation((_m, _sdk, _kind, _path, _step, _id, active) => {
    signal = active;
    return new Promise(() => {});
  });
  const done = vi.fn();
  render(
    <LedgerFlow
      manifest={{} as FullManifest}
      onDone={done}
      onIdentity={vi.fn()}
      disabled={false}
      onBusy={vi.fn()}
    />,
  );
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "Ledger USB" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel Ledger connection" }));
  expect(signal?.aborted).toBe(true);
  expect(done).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Nothing was sent to Seeds");
});
