// @vitest-environment-options {"url":"https://key.seeds.honest.money/"}
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WalletFlow } from "./WalletFlow";
import { walletSignIn } from "@/lib/seeds-key/flows";
import type { FullManifest } from "@/lib/seeds-key/manifest";

vi.mock("./LedgerFlow", () => ({ LedgerFlow: () => null }));
vi.mock("@/lib/seeds-key/manifest", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/seeds-key/manifest")>()),
  validateActiveManifest: vi.fn(),
}));
const present = { evm: false, sol: false };
vi.mock("@/lib/seeds-key/flows", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/seeds-key/flows")>()),
  hasEvm: () => present.evm,
  hasSol: () => present.sol,
  walletSignIn: vi.fn(),
}));

const REQ = `https://seeds.honest.money/api/public/key-signin/manifest/${"a".repeat(32)}`;
const m = { challenge_id: "a".repeat(32) } as FullManifest;
const onDone = vi.fn();
const show = () =>
  render(<WalletFlow m={m} requestUrl={REQ} onDone={onDone} onIdentity={vi.fn()} />);
const announce = (uuid: string, name: string, provider: unknown) =>
  act(() => {
    window.dispatchEvent(
      new CustomEvent("eip6963:announceProvider", { detail: { info: { uuid, name }, provider } }),
    );
  });

beforeEach(() => {
  present.evm = false;
  present.sol = false;
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it("lists every installed wallet by name and signs with the one the member picks", async () => {
  present.evm = true;
  vi.mocked(walletSignIn).mockResolvedValue({ signedIn: true, pocket: 1106, newAccount: false });
  show();
  const metamask = { request: vi.fn() };
  const coinbase = { request: vi.fn() };
  announce("1", "MetaMask", metamask);
  announce("2", "Coinbase Wallet", coinbase);
  expect(screen.getByRole("button", { name: /MetaMask/ })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: /Coinbase Wallet/ }));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  expect(walletSignIn).toHaveBeenCalledTimes(1);
  const call = vi.mocked(walletSignIn).mock.calls[0];
  expect(call?.[1]).toBe("evm");
  expect(call?.[4]?.ethereum).toBe(coinbase);
});

it("shows which of the three approvals is waiting, and cancelling sends nothing", async () => {
  present.sol = true;
  let step: (s: string) => void = () => {};
  let signal: AbortSignal | undefined;
  vi.mocked(walletSignIn).mockImplementation((_m, _which, onStep, _id, options) => {
    step = onStep;
    signal = options?.signal;
    return new Promise(() => {});
  });
  show();
  fireEvent.click(screen.getByRole("button", { name: /Phantom/ }));
  act(() => step("Signature 2 of 3 — checks it's repeatable"));
  const current = screen.getAllByRole("listitem").filter((li) => li.getAttribute("aria-current"));
  expect(current).toHaveLength(1);
  expect(current[0]).toHaveTextContent("Check it can be rebuilt");
  expect(screen.queryByRole("button", { name: /Phantom/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(signal?.aborted).toBe(true);
  expect(onDone).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Nothing was sent to Seeds");
  expect(screen.getByRole("button", { name: /Phantom/ })).toBeEnabled();
});

it("turns a wallet refusal into plain words", async () => {
  present.evm = true;
  vi.mocked(walletSignIn).mockRejectedValue({ code: 4001, message: "User rejected the request." });
  show();
  fireEvent.click(screen.getByRole("button", { name: /MetaMask/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("You cancelled in your wallet");
});

it("offers to open this request inside a wallet app on a phone with no wallet", () => {
  vi.stubGlobal("navigator", {
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
  });
  show();
  const link = screen.getByRole("link", { name: "Open in MetaMask" });
  expect(link.getAttribute("href")).toContain(encodeURIComponent(REQ));
  expect(screen.getByRole("link", { name: "Open in Phantom" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Copy this page's link/ })).toBeEnabled();
});
