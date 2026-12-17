/**
 * Finds the browser wallets a member has installed (EIP-6963) so they can pick one by name
 * instead of getting whichever wallet happened to claim window.ethereum.
 * Nothing here signs or sends anything; the chosen provider is passed to walletSignIn unchanged.
 */
export type Eip1193 = {
  request: (a: { method: string; params?: unknown[] }) => Promise<unknown>;
};
export type FoundWallet = {
  id: string;
  name: string;
  /** The maker's reverse-domain ID (e.g. io.metamask). Wallet-declared, so a hint, not proof. */
  maker: string | null;
  icon: string | null;
  provider: Eip1193;
};

const MAX_WALLETS = 12;
const MAX_ICON = 200_000;

/** Wallet announcements are untrusted page input: keep only a bounded name, maker ID and inline image. */
export function cleanWallet(detail: unknown): FoundWallet | null {
  if (!detail || typeof detail !== "object") return null;
  const { info, provider } = detail as { info?: unknown; provider?: unknown };
  if (!info || typeof info !== "object" || !provider || typeof provider !== "object") return null;
  if (typeof (provider as { request?: unknown }).request !== "function") return null;
  const { uuid, name, icon, rdns } = info as {
    uuid?: unknown;
    name?: unknown;
    icon?: unknown;
    rdns?: unknown;
  };
  if (typeof uuid !== "string" || !uuid || uuid.length > 100) return null;
  if (typeof name !== "string") return null;
  const label = name.replace(/\s+/g, " ").trim().slice(0, 40);
  if (!label) return null;
  const image =
    typeof icon === "string" &&
    icon.length <= MAX_ICON &&
    /^data:image\/[a-z0-9.+-]+[;,]/i.test(icon)
      ? icon
      : null;
  const maker =
    typeof rdns === "string" && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(rdns) && rdns.length <= 80
      ? rdns.toLowerCase()
      : null;
  return { id: uuid, name: label, maker, icon: image, provider: provider as Eip1193 };
}

/** Asks installed wallets to announce themselves; returns a function that stops listening. */
export function watchWallets(onChange: (wallets: FoundWallet[]) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const found: FoundWallet[] = [];
  const onAnnounce = (event: Event) => {
    const wallet = cleanWallet((event as CustomEvent<unknown>).detail);
    if (!wallet || found.length >= MAX_WALLETS) return;
    if (found.some((f) => f.id === wallet.id || f.provider === wallet.provider)) return;
    found.push(wallet);
    onChange([...found]);
  };
  window.addEventListener("eip6963:announceProvider", onAnnounce);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  return () => window.removeEventListener("eip6963:announceProvider", onAnnounce);
}

/** Best-effort name for a wallet that only exposes the older window.ethereum. */
export function legacyWalletName(eth: unknown): string {
  const flags = (eth && typeof eth === "object" ? eth : {}) as Record<string, unknown>;
  if (flags["isRabby"] === true) return "Rabby";
  if (flags["isCoinbaseWallet"] === true) return "Coinbase Wallet";
  if (flags["isTrust"] === true || flags["isTrustWallet"] === true) return "Trust Wallet";
  if (flags["isPhantom"] === true) return "Phantom";
  return "MetaMask or another browser wallet";
}

/** Which of the three signatures a progress line refers to (0 = connecting / none yet). */
export function signatureStep(step: string | null): 0 | 1 | 2 | 3 {
  const n = step ? /^Signature ([123]) of 3/.exec(step)?.[1] : undefined;
  return n === "1" ? 1 : n === "2" ? 2 : n === "3" ? 3 : 0;
}

/** Plain-English text for the common wallet refusals; other messages pass through unchanged. */
export function explainWalletError(e: unknown): string {
  const code = e && typeof e === "object" ? (e as { code?: unknown }).code : undefined;
  const message =
    e && typeof e === "object" && typeof (e as { message?: unknown }).message === "string"
      ? (e as { message: string }).message
      : "";
  if (
    code === 4001 ||
    code === "ACTION_REJECTED" ||
    /^user (rejected|denied|cancel)/i.test(message)
  )
    return "You cancelled in your wallet. Nothing was sent to Seeds — start again whenever you're ready.";
  if (code === -32002)
    return "Your wallet already has a request waiting. Open your wallet, finish or dismiss it, then try again.";
  return message || "Something went wrong with the wallet. Try again.";
}
