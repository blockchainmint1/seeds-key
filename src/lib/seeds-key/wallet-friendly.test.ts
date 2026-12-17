import { afterEach, expect, it, vi } from "vitest";
import {
  cleanWallet,
  explainWalletError,
  legacyWalletName,
  signatureStep,
  watchWallets,
} from "./wallet-discovery";
import { keyWalletUrl, walletAppLinks } from "./wallet-links";

const provider = { request: async () => null };
const KEY = "https://key.seeds.honest.money";
const REQ = `https://seeds.honest.money/api/public/key-signin/manifest/${"a".repeat(32)}`;

afterEach(() => vi.restoreAllMocks());

it("keeps only a bounded name and an inline image from a wallet announcement", () => {
  const ok = cleanWallet({
    info: {
      uuid: "u1",
      name: "  Meta\nMask  ",
      icon: "data:image/svg+xml;base64,AAAA",
      rdns: "io.metamask",
    },
    provider,
  });
  expect(ok).toEqual({
    id: "u1",
    name: "Meta Mask",
    maker: "io.metamask",
    icon: "data:image/svg+xml;base64,AAAA",
    provider,
  });
  expect(
    cleanWallet({
      info: { uuid: "u2", name: "x".repeat(90), icon: "https://evil.example/a.png" },
      provider,
    }),
  ).toMatchObject({ name: "x".repeat(40), maker: null, icon: null });
  // The maker ID is shown to members, so anything that isn't a plain reverse-domain is dropped.
  for (const rdns of ["io.metamask<b>", "metamask", "io metamask", `io.${"a".repeat(90)}`, 7])
    expect(cleanWallet({ info: { uuid: "u5", name: "MetaMask", rdns }, provider })).toMatchObject({
      maker: null,
    });
  expect(cleanWallet({ info: { uuid: "u3", name: "No provider" } })).toBeNull();
  expect(cleanWallet({ info: { uuid: "u4", name: "Bad" }, provider: {} })).toBeNull();
  expect(cleanWallet({ info: { uuid: "", name: "Bad" }, provider })).toBeNull();
  expect(cleanWallet(null)).toBeNull();
});

it("lists each announced wallet once and stops listening on cleanup", () => {
  const seen = vi.fn();
  const stop = watchWallets(seen);
  const announce = (uuid: string, p: unknown) =>
    window.dispatchEvent(
      new CustomEvent("eip6963:announceProvider", {
        detail: { info: { uuid, name: uuid }, provider: p },
      }),
    );
  announce("a", provider);
  announce("a", provider);
  announce("b", { request: async () => null });
  expect(seen).toHaveBeenCalledTimes(2);
  expect(seen.mock.calls[1]?.[0]).toHaveLength(2);
  stop();
  announce("c", { request: async () => null });
  expect(seen).toHaveBeenCalledTimes(2);
});

it("names older wallets and reads signature progress", () => {
  expect(legacyWalletName({ isCoinbaseWallet: true })).toBe("Coinbase Wallet");
  expect(legacyWalletName({ isTrust: true })).toBe("Trust Wallet");
  expect(legacyWalletName(undefined)).toMatch(/MetaMask/);
  expect(signatureStep("Signature 2 of 3 — checks it's repeatable")).toBe(2);
  expect(signatureStep("Connecting…")).toBe(0);
  expect(signatureStep(null)).toBe(0);
});

it("explains a wallet cancellation without hiding other errors", () => {
  expect(explainWalletError({ code: 4001, message: "User rejected the request." })).toMatch(
    /You cancelled/,
  );
  expect(explainWalletError({ code: -32002 })).toMatch(/already has a request/);
  expect(explainWalletError(new Error("This sign-in request has expired."))).toBe(
    "This sign-in request has expired.",
  );
  expect(explainWalletError(undefined)).toMatch(/Try again/);
});

it("builds wallet-app links that reopen exactly this request on this Key host", () => {
  const url = keyWalletUrl(KEY, REQ);
  expect(url).toBe(`${KEY}/?kind=wallet&r=${encodeURIComponent(REQ)}`);
  // Only Phantom's link format is confirmed against its maker's documentation (review W2).
  expect(walletAppLinks(KEY, REQ)).toEqual([
    {
      name: "Phantom",
      href: `https://phantom.com/ul/browse/${encodeURIComponent(url ?? "")}?ref=${encodeURIComponent(KEY)}`,
    },
  ]);
});

it("offers no wallet-app links for a request that isn't a secure address", () => {
  expect(walletAppLinks(KEY, "javascript:alert(1)")).toEqual([]);
  expect(walletAppLinks(KEY, "http://seeds.honest.money/x")).toEqual([]);
  expect(walletAppLinks("not a url", REQ)).toEqual([]);
});
