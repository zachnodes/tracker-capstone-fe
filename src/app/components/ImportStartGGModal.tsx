import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { CheckCircle2, Download, Link2, Loader2 } from "lucide-react";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useLinkStartgg, useSyncStartgg } from "../hooks/useStartgg";

interface ImportStartGGModalProps {
  open: boolean;
  onClose: () => void;
}

// Step 1: link a start.gg profile (once). Step 2: sync, which imports every new set.
export function ImportStartGGModal({ open, onClose }: ImportStartGGModalProps) {
  const { data: currentUser } = useCurrentUser();
  const linkStartgg = useLinkStartgg();
  const syncStartgg = useSyncStartgg();
  const [profileUrl, setProfileUrl] = useState("");
  const [changingAccount, setChangingAccount] = useState(false);

  const isLinked = !!currentUser?.startggPlayerId;
  const showLinkForm = !isLinked || changingAccount;
  const busy = linkStartgg.isPending || syncStartgg.isPending;

  function handleClose() {
    if (busy) return;
    setProfileUrl("");
    setChangingAccount(false);
    linkStartgg.reset();
    syncStartgg.reset();
    onClose();
  }

  function handleUrlChange(event: ChangeEvent<HTMLInputElement>) {
    setProfileUrl(event.target.value);
  }

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    syncStartgg.reset();
    try {
      await linkStartgg.mutateAsync(profileUrl.trim());
      setChangingAccount(false);
      setProfileUrl("");
    } catch {
      // error is shown from linkStartgg.error
    }
  }

  function handleSync() {
    syncStartgg.mutate();
  }

  function startChangingAccount() {
    setChangingAccount(true);
    linkStartgg.reset();
    syncStartgg.reset();
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg border-slate-800 bg-slate-900 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl text-white">Import from start.gg</DialogTitle>
          <DialogDescription className="text-slate-400">
            Link your start.gg profile, then sync to import your tournament sets.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Linked status */}
          {isLinked && !changingAccount && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                <span className="text-sm text-slate-200 truncate">
                  {linkStartgg.data ? `Linked as ${linkStartgg.data.gamerTag}` : "start.gg account linked"}
                </span>
              </div>
              <button
                type="button"
                onClick={startChangingAccount}
                disabled={busy}
                className="text-xs text-slate-400 hover:text-white shrink-0"
              >
                Change account
              </button>
            </div>
          )}

          {/* Step 1: link */}
          {showLinkForm && (
            <form onSubmit={handleLink} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="profileUrl" className="text-slate-200">start.gg profile URL</Label>
                <Input
                  id="profileUrl"
                  placeholder="https://www.start.gg/user/abc123"
                  value={profileUrl}
                  onChange={handleUrlChange}
                  required
                  className="border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
                />
                <p className="text-xs text-slate-500">
                  Open your profile on start.gg and copy the address from your browser.
                </p>
              </div>

              {linkStartgg.isError && (
                <p role="alert" className="rounded-md border border-red-800 bg-red-950/50 px-3 py-2 text-sm text-red-300">
                  {linkStartgg.error.message}
                </p>
              )}

              <div className="flex justify-end gap-3">
                {changingAccount && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setChangingAccount(false)}
                    disabled={busy}
                    className="text-slate-400 hover:text-white hover:bg-slate-800"
                  >
                    Keep current account
                  </Button>
                )}
                <Button type="submit" disabled={busy} className="bg-red-600 hover:bg-red-700 text-white">
                  {linkStartgg.isPending
                    ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Linking...</>
                    : <><Link2 className="w-4 h-4 mr-2" /> Link account</>}
                </Button>
              </div>
            </form>
          )}

          {/* Step 2: sync */}
          {isLinked && !changingAccount && (
            <div className="space-y-3">
              <p className="text-sm text-slate-400">
                Sync imports every completed singles set from your start.gg account. Sets you've already imported are skipped,
                so it's safe to sync again after each tournament.
              </p>

              {syncStartgg.isSuccess && (
                <p role="status" className="rounded-md border border-green-800 bg-green-950/40 px-3 py-2 text-sm text-green-300">
                  {syncStartgg.data.imported === 0
                    ? `You're up to date. No new sets (${syncStartgg.data.skipped} skipped).`
                    : `Imported ${syncStartgg.data.imported} new set${syncStartgg.data.imported !== 1 ? "s" : ""} (${syncStartgg.data.skipped} skipped).`}
                </p>
              )}
              {syncStartgg.isError && (
                <p role="alert" className="rounded-md border border-red-800 bg-red-950/50 px-3 py-2 text-sm text-red-300">
                  {syncStartgg.error.message}
                </p>
              )}

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleClose}
                  disabled={busy}
                  className="text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  {syncStartgg.isSuccess ? "Done" : "Close"}
                </Button>
                <Button type="button" onClick={handleSync} disabled={busy} className="bg-red-600 hover:bg-red-700 text-white">
                  {syncStartgg.isPending
                    ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Syncing...</>
                    : <><Download className="w-4 h-4 mr-2" /> Sync sets</>}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
