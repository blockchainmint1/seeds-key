import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Smartphone, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LedgerFlow } from "@/components/LedgerFlow";
import { hasEvm, hasSol, walletSignIn } from "@/lib/seeds-key/flows";
import {
  validateActiveManifest,
  type FullManifest,
  type HandoffResult,
} from "@/lib/seeds-key/manifest";
import {
  explainWalletError,
  legacyWalletName,
  signatureStep,
  watchWallets,
  type Eip1193,
  type FoundWallet,
} from "@/lib/seeds-key/wallet-discovery";
import { keyWalletUrl, walletAppLinks, type WalletAppLink } from "@/lib/seeds-key/wallet-links";

const STEPS = [
  {
    title: "Create your trading pocket",
    text: "Your wallet signs a message that builds your Seeds pocket on this device.",
  },
  {
    title: "Check it can be rebuilt",
    text: "The same message once more, so this wallet can always reopen the same pocket.",
  },
  { title: "Sign in to Seeds", text: "One last approval opens your account." },
] as const;

function StepList({ current, active }: { current: number; active: boolean }) {
  return (
    <ol className="panel space-y-4 p-5" aria-label="The three approvals">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const done = active && current > n;
        const now = active && current === n;
        return (
          <li
            key={s.title}
            aria-current={now ? "step" : undefined}
            className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3"
          >
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm ${
                done
                  ? "border-success bg-success text-background"
                  : now
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground"
              }`}
            >
              {done ? (
                <Check className="size-4" aria-label="Done" />
              ) : now ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                n
              )}
            </span>
            <span className="min-w-0">
              <span className={`block font-medium ${now ? "text-primary" : ""}`}>{s.title}</span>
              <span className="block text-sm text-muted-foreground">{s.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function WalletButton({
  name,
  maker,
  tag,
  icon,
  disabled,
  onClick,
}: {
  name: string;
  maker?: string | null;
  tag: string;
  icon: string | null;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="outline"
      disabled={disabled}
      onClick={onClick}
      className="grid h-auto min-h-14 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left text-base whitespace-normal"
    >
      {icon ? (
        <img src={icon} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md" />
      ) : (
        <Wallet className="size-7! shrink-0 text-primary" aria-hidden />
      )}
      <span className="min-w-0 break-words">
        <span className="block">{name}</span>
        {maker && (
          <span className="block font-mono text-xs break-all text-muted-foreground">{maker}</span>
        )}
      </span>
      <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
        {tag}
      </span>
    </Button>
  );
}

export function WalletFlow({
  m,
  requestUrl,
  onDone,
  onIdentity,
}: {
  m: FullManifest;
  requestUrl: string;
  onDone: (d: HandoffResult) => void;
  onIdentity: (name: string) => void;
}) {
  const controller = useRef<AbortController | null>(null);
  // True from the moment the last approval is handed to Seeds: from then on Cancel is withdrawn,
  // because "nothing was sent" would no longer be true and Seeds may be holding the sign-in.
  const sendingRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [wallets, setWallets] = useState<FoundWallet[]>([]);
  const [avail, setAvail] = useState({ evm: false, sol: false, legacy: "", phone: false });
  const [links, setLinks] = useState<{ page: string | null; apps: WalletAppLink[] }>({
    page: null,
    apps: [],
  });
  const [copied, setCopied] = useState(false);
  const [ledgerBusy, setLedgerBusy] = useState(false);

  useEffect(() => {
    setAvail({
      evm: hasEvm(),
      sol: hasSol(),
      legacy: legacyWalletName((window as unknown as { ethereum?: unknown }).ethereum),
      phone: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent),
    });
    setLinks({
      page: keyWalletUrl(window.location.origin, requestUrl),
      apps: walletAppLinks(window.location.origin, requestUrl),
    });
    const stop = watchWallets(setWallets);
    return () => {
      stop();
      controller.current?.abort();
    };
  }, [requestUrl]);

  const evmAllowed = !m.kinds || m.kinds.includes("evm");
  const solAllowed = !m.kinds || m.kinds.includes("sol");
  const busy = !!step;

  const go = (which: "evm" | "sol", provider?: Eip1193) => {
    if (ledgerBusy || busy || controller.current) return;
    try {
      validateActiveManifest(m);
      if (m.kinds && !m.kinds.includes(which))
        throw new Error("This request doesn't allow this wallet. Start again on Seeds.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Start again on Seeds.");
      return;
    }
    const active = new AbortController();
    controller.current = active;
    setErr(null);
    setStep("Connecting to your wallet…");
    walletSignIn(m, which, setStep, onIdentity, {
      ...(provider ? { ethereum: provider } : {}),
      signal: active.signal,
      onSending: () => {
        if (controller.current !== active) return;
        sendingRef.current = true;
        setSending(true);
      },
    })
      .then(
        // A finished hand-off is always shown: Seeds may be waiting for a final confirmation.
        onDone,
        (e: unknown) => {
          if (!active.signal.aborted) setErr(explainWalletError(e));
        },
      )
      .finally(() => {
        if (controller.current === active) {
          controller.current = null;
          sendingRef.current = false;
          setSending(false);
          setStep(null);
        }
      });
  };

  const cancel = () => {
    // Once the hand-off is on its way it is no longer ours to cancel; the result is shown instead.
    if (sendingRef.current) return;
    controller.current?.abort();
    controller.current = null;
    setStep(null);
    setErr("Cancelled. Nothing was sent to Seeds. Dismiss any request still open in your wallet.");
  };

  const none = wallets.length === 0 && !avail.evm && !avail.sol;
  const sameName = wallets.some((a) =>
    wallets.some((b) => a !== b && a.name.toLowerCase() === b.name.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <h1 className="text-4xl">Use your own wallet</h1>
      <p className="text-muted-foreground">
        Three quick approvals in your wallet and you're in. No coins move, nothing is spent, and
        there are no network fees.
      </p>
      <StepList current={signatureStep(step)} active={busy} />
      {sending ? (
        <div className="space-y-3">
          <p role="status" className="text-primary">
            Sending your sign-in to Seeds…
          </p>
          <p className="text-sm text-muted-foreground">
            Your last approval is on its way, so it can no longer be cancelled here. Stay on this
            page for the result.
          </p>
        </div>
      ) : busy ? (
        <div className="space-y-3">
          <p role="status" className="text-primary">
            {step}
          </p>
          <p className="text-sm text-muted-foreground">
            Waiting for your wallet. If you don't see a pop-up, open your wallet — the request is
            waiting there.
          </p>
          <Button variant="outline" onClick={cancel}>
            <X /> Cancel
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            This opens a separate trading pocket for Seeds. Your trading balance shows on Seeds, not
            inside your wallet. Pick the same wallet and account every time — a different one opens
            a different pocket.
          </p>
          <h2 className="text-2xl">Choose your wallet</h2>
          <div className={none ? "hidden" : "grid gap-3"}>
            {wallets.map((wallet) => (
              <WalletButton
                key={wallet.id}
                name={wallet.name}
                maker={wallet.maker}
                tag="Ethereum"
                icon={wallet.icon}
                disabled={ledgerBusy || !evmAllowed}
                onClick={() => go("evm", wallet.provider)}
              />
            ))}
            {wallets.length === 0 && avail.evm && (
              <WalletButton
                name={avail.legacy}
                tag="Ethereum"
                icon={null}
                disabled={ledgerBusy || !evmAllowed}
                onClick={() => go("evm")}
              />
            )}
            {avail.sol && (
              <WalletButton
                name="Phantom"
                tag="Solana"
                icon={null}
                disabled={ledgerBusy || !solAllowed}
                onClick={() => go("sol")}
              />
            )}
          </div>
          {sameName && (
            <p role="note" className="panel border-destructive/50 p-4 text-sm">
              Two wallets here use the same name. Check the maker ID in small type under each name
              and pick the one you installed yourself. If you don't recognise one, remove that
              browser extension before signing in.
            </p>
          )}
          {wallets.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Ledger or Trezor connected through one of these wallets works too.
            </p>
          )}
          {none && (
            <div className="panel space-y-4 p-5">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
                <Smartphone className="size-6 shrink-0 text-primary" aria-hidden />
                <p className="min-w-0 text-sm">
                  {avail.phone
                    ? "This browser can't reach your wallet app. Open this page inside your wallet app's own browser instead."
                    : "No wallet was found in this browser. Install your wallet's browser extension and reload this page, open this page inside your wallet app on your phone, or connect a Ledger below."}
                </p>
              </div>
              {links.page && (
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    className="h-12 w-full"
                    onClick={() => {
                      const page = links.page;
                      if (!page) return;
                      navigator.clipboard?.writeText(page).then(
                        () => setCopied(true),
                        () =>
                          setErr(
                            "Couldn't copy the link. Start again on Seeds from your wallet's browser.",
                          ),
                      );
                    }}
                  >
                    <Copy /> {copied ? "Link copied" : "Copy this page's link"}
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Paste the link into the browser inside your wallet app. Check the match code
                    again there, then come back to your Seeds screen when you've finished.
                  </p>
                </div>
              )}
              {avail.phone && links.apps.length > 0 && (
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {links.apps.map((app) => (
                      <Button key={app.name} asChild variant="outline" size="lg" className="h-12">
                        <a href={app.href} rel="noopener noreferrer">
                          Open in {app.name}
                        </a>
                      </Button>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    A shortcut: this button passes this sign-in link through the wallet maker's own
                    link service to open the app. Copying the link above involves nobody else.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
      <LedgerFlow
        manifest={m}
        onDone={onDone}
        onIdentity={onIdentity}
        disabled={busy || ledgerBusy}
        onBusy={setLedgerBusy}
      />
      {err && (
        <div role="alert" className="panel border-destructive/50 p-5 text-destructive">
          {err}
        </div>
      )}
    </div>
  );
}
