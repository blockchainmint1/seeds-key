/**
 * Phone hand-off: links that reopen this exact sign-in request inside a wallet app's own
 * browser, where the wallet can sign.
 *
 * Only a link whose format matches the wallet maker's current documentation is offered:
 *  - Phantom   https://phantom.com/ul/browse/<url>?ref=<ref>
 * MetaMask, Coinbase Wallet and Trust Wallet links are deliberately absent (wallet-screen
 * review W2, 2026-12-17): their formats could not be confirmed against current vendor docs.
 * Add one back only after it has been tapped on a real phone and reopened this exact request.
 *
 * The request address is not a secret (the match code and Seeds' final confirmation guard it),
 * but an app link does pass it through the wallet maker's link service — so copying the link,
 * which involves nobody else, is offered first and the Privacy page says so.
 */
export type WalletAppLink = { name: string; href: string };

/** This page's address for the same wallet request, or null when either part isn't usable. */
export function keyWalletUrl(keyOrigin: string, requestUrl: string): string | null {
  try {
    const key = new URL(keyOrigin);
    const request = new URL(requestUrl);
    if (key.protocol !== "https:" || request.protocol !== "https:") return null;
    return `${key.origin}/?kind=wallet&r=${encodeURIComponent(request.href)}`;
  } catch {
    return null;
  }
}

export function walletAppLinks(keyOrigin: string, requestUrl: string): WalletAppLink[] {
  const url = keyWalletUrl(keyOrigin, requestUrl);
  if (!url) return [];
  const enc = encodeURIComponent(url);
  return [
    {
      name: "Phantom",
      href: `https://phantom.com/ul/browse/${enc}?ref=${encodeURIComponent(new URL(keyOrigin).origin)}`,
    },
  ];
}
