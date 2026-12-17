# Key boundary rules

- Keep the upstream Vault protocol verbatim under `key-signin`; configure its independently verified signer through the local wrapper so upstream empty defaults cannot disable production pairing.
- Add upstream manifest checks to, never in place of, Key's host-dependent trust and exact-endpoint checks; stronger local checks prevent preview-to-production key handoffs.
- Accept bounded signed future request paths without enabling extra response keys; request compatibility must not silently expand exports.
- Keep post-submit confirmation visible and return explicitly to SEEDS; reloading a consumed challenge can erase held-change instructions.
- Browser wallets are discovered with EIP-6963 in `seeds-key/wallet-discovery.ts` (announcements sanitized: bounded name, inline `data:image` icon only) and the chosen provider is passed unchanged to `walletSignIn`; phone hand-off uses the wallets' own open-in-app links from `wallet-links.ts`, not WalletConnect. Why: a named picker avoids signing with the wrong wallet (a different wallet is a different pocket), and the owner declined an outside relay service.
