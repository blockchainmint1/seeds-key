# Seeds Key — status

## Done

- Cold Storage Coin sign-in (QR scan, pocket 1106 derivation, encrypted handoff to SEEDS)
- Own-wallet sign-in (EIP-1193 browser wallets and Phantom, byte-exact messages, repeatable signatures)
- Direct Ledger sign-in over USB and Bluetooth (Ethereum app, official SDKs loaded only after Continue)
- HME Vault link (Key side): request QR, animated answer scan, full answer re-check before one POST
- Always-pocket-1106 sync with SEEDS (shared rules re-copied verbatim)
- Request safeguards: host binding, time checks, match code, Continue gate, held-change handling
- Hardened delivery: strict-dynamic script policy, no-referrer meta, built-output guard script
- Key-side Vault v2 request verification, bounded modern QR scans, timeout and abortable handoff; coordination instructions
- Approved re-audit repairs: preview-only trust, unavailable Vault choice hidden, larger request QR, font notices and security/provenance/verifier docs; 145 tests and built-output guard pass
- Specific, allowlisted Seeds handoff refusal messages; signed text, signatures and keys remain unchanged.
- Bobby reports successful Vault-to-SEEDS pairing on his phone.
- Key-side optional signed Vault seed-fingerprint label and unchanged forwarding; 159 tests pass. Cross-project instructions and auditor handoff prepared.
- Approved new-coin preparation complete on Key: preserved signer through a local wrapper around the verbatim SEEDS protocol, bounded future request paths, 1106-only boundaries and single POST, updated reference callers, exact crypto versions, HYPE/AVAX coverage, unchanged 16-family exports and Vault label. All 175 tests pass; desktop/phone synthetic wallet flows preserve held confirmation.
- Independent auditor approved preparation `b7dfba9` and ran the built-output guard successfully; verified the pinned KMS key and real signed example. Owner-approved fixed-clock fixture/tamper/expiry tests and clear Vault pocket check complete; 179 tests pass.
- Cross-project source check (2026-11-25): Vault `f4d7de00` has its active 40-path verifier and signed label; SEEDS `246101b3` verifies/stores/displays that label. Prior missing-pin, missing-label and missing-active-verifier code blockers are closed. HME Wallet checked at `d2e662bf`.
- Friendlier own-wallet sign-in (2026-12-17): named wallet picker for every installed wallet, three-approval guide with live progress and Cancel, plain-English wallet errors, and open-in-wallet-app links plus copy-link for phones. Signed messages, pocket derivation and the hand-off are unchanged. WalletConnect declined by owner for now.
- Wallet-screen review repairs (2026-12-17, owner approved all four): Vite 8.1.7 and cross-spawn 7.1.2 (no critical advisories left); only Phantom's confirmed open-in-app link, shown after copy-link, with a Privacy page sentence; Cancel withdrawn once the sign-in is being sent so "nothing was sent" stays true; wallet maker ID shown with a same-name warning. 192 tests pass.

## Next

- Reviewed wallet release `89833d2` published 2026-12-18 02:02 UTC; published commit confirmed, live browser loaded without page errors, CSP/nonces/no-referrer/frame protection checked and reviewed wallet markers found in live scripts.
- Cancel alignment follow-up complete in preview: Ledger/Vault withdraw Cancel at sending, Ledger disconnect after sending preserves result, pre-send cancellation/unmount safeguards retained. 197 tests pass; typecheck OK; lint has zero errors and one existing UI warning; built-output guard passed. Await independent review before publishing.
- Ledger helper warning remains: supported recursive update fixed semver 6.3.1 to 6.3.2, but Ledger pins 7.8.5/7.7.3; current app and transport releases still pin vulnerable helpers. Await vendor-compatible fixed releases; no forced overrides. Fresh dependency scan also reports source-map-js and js-yaml advisories for separate assessment.

- Real-device wallet test: MetaMask, Coinbase Wallet, Trust Wallet and Phantom on desktop, and on iPhone/Android via copy-link and Phantom's open-in-app link; MetaMask, Coinbase and Trust app links return only after each is tapped on a real phone (does the link open the request, do all three approvals repeat, does the original Seeds screen finish); publish an honest compatibility list afterwards. The reviewed wallet screen is now published; real-device compatibility checks remain open.

- Current Vault compatibility APK — await its independent approval and release artifact/build-run evidence; active-verifier source work is complete, but its installed APK is not verified here.
- Compatibility release coordination — await authorized production phone test of current reviewed builds, SEEDS final confirmation/readback and release authorization; check live headers/assets after publish. The preparation audit and built-output guard at `b7dfba9` are complete; the small follow-up commit accompanies the new review packet.
- [x] XLM/TON/SUI export — enabled after SEEDS' written go-ahead (2026-11-25, live 3387f3b); published 2026-11-25 03:12 UTC (f5063fc; live assets matched by independent reviewer, guard passed). Remaining: real-phone test Vault 1.0.5 → live Key → SEEDS 19-entry readback.
- Direct Vault entry for SEEDS' `?kind=vault` link — separate navigation request in SEEDS' roadmap, not implemented in this review-tidy-up scope; existing coin → Continue → Vault flow remains available.
- Private vulnerability-report destination — awaiting an owner-approved inbox or confirmed private repository reporting
- Physical Ledger verification across models, firmware and browsers
- Complete physical coin scan with a coordinated test request
- Independent security review of the full flow before wider promotion
