/**
 * Phone hand-off: links that reopen this exact sign-in request inside a wallet app's own
 * browser, where the wallet can sign. Formats are the wallets' published ones:
 *  - MetaMask  https://link.metamask.io/dapp/{dappUrl}
 *  - Phantom   https://phantom.com/ul/browse/<url>?ref=<ref>
 *  - Coinbase  https://go.cb-w.com/dapp?cb_url=<url>
 *  - Trust     https://link.trustwallet.com/open_url?coin_id=60&url=<url>
 * The request address is not a secret (the match code and Seeds' final confirmation guard it),
 * but these links do pass it through the wallet maker's link service — hence the copy option.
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
    { name: "MetaMask", href: `https://link.metamask.io/dapp/${url.replace(/^https:\/\//, "")}` },
    { name: "Coinbase Wallet", href: `https://go.cb-w.com/dapp?cb_url=${enc}` },
    { name: "Trust Wallet", href: `https://link.trustwallet.com/open_url?coin_id=60&url=${enc}` },
    {
      name: "Phantom",
      href: `https://phantom.com/ul/browse/${enc}?ref=${encodeURIComponent(new URL(keyOrigin).origin)}`,
    },
  ];
}
