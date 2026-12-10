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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { useCreateSet } from "../hooks/useCreateSet";
import { checkSetInput } from "../types/sets";
import type { MatchResult } from "../types/sets";

interface AddMatchFormProps {
  open: boolean;
  onClose: () => void;
}

function today() {
  return new Date().toISOString().split("T")[0];
}

const inputClass = "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500";

export function AddMatchForm({ open, onClose }: AddMatchFormProps) {
  const createSet = useCreateSet();
  const [date, setDate] = useState(today());
  const [opponentTag, setOpponentTag] = useState("");
  const [tournamentName, setTournamentName] = useState("");
  const [roundName, setRoundName] = useState("");
  const [result, setResult] = useState("Win"); // "Win", "Loss" or "None"
  const [scoreUser, setScoreUser] = useState("");
  const [scoreOpponent, setScoreOpponent] = useState("");
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setDate(today());
    setOpponentTag("");
    setTournamentName("");
    setRoundName("");
    setResult("Win");
    setScoreUser("");
    setScoreOpponent("");
    setError(null);
    createSet.reset();
  }

  function handleClose() {
    if (createSet.isPending) return;
    resetForm();
    onClose();
  }

  function handleText(setter: (value: string) => void) {
    return function (event: ChangeEvent<HTMLInputElement>) {
      setter(event.target.value);
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const chosenResult: MatchResult | null = result === "None" ? null : (result as MatchResult);
    const checked = checkSetInput(opponentTag, scoreUser, scoreOpponent, chosenResult);
    if (checked.error) {
      setError(checked.error);
      return;
    }

    try {
      await createSet.mutateAsync({
        opponentTag: opponentTag.trim(),
        tournamentName: tournamentName.trim() === "" ? null : tournamentName.trim(),
        roundName: roundName.trim() === "" ? null : roundName.trim(),
        result: chosenResult,
        scoreUser: checked.scoreUser,
        scoreOpponent: checked.scoreOpponent,
        playedAt: new Date(`${date}T12:00:00`).toISOString(),
      });
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the match");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-slate-800 bg-slate-900 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl text-white">Add Match Record</DialogTitle>
          <DialogDescription className="text-slate-400">
            Manually add a set, like a local, a money match or friendlies
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          {/* Opponent + date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="opponentTag" className="text-slate-200">Opponent *</Label>
              <Input
                id="opponentTag"
                placeholder="Their tag"
                value={opponentTag}
                onChange={handleText(setOpponentTag)}
                required
                className={inputClass}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date" className="text-slate-200">Date *</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={handleText(setDate)}
                required
                className={inputClass}
              />
            </div>
          </div>

          {/* Tournament + round */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tournamentName" className="text-slate-200">Tournament</Label>
              <Input
                id="tournamentName"
                placeholder="e.g. Sunday Local #41, Friendlies"
                value={tournamentName}
                onChange={handleText(setTournamentName)}
                className={inputClass}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="roundName" className="text-slate-200">Round</Label>
              <Input
                id="roundName"
                placeholder="e.g. Losers Round 1"
                value={roundName}
                onChange={handleText(setRoundName)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Result + score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="result" className="text-slate-200">Result</Label>
              <Select value={result} onValueChange={setResult}>
                <SelectTrigger id="result" className="border-slate-700 bg-slate-800 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-slate-700 bg-slate-800">
                  <SelectItem value="Win" className="text-white focus:bg-slate-700 focus:text-white">Win</SelectItem>
                  <SelectItem value="Loss" className="text-white focus:bg-slate-700 focus:text-white">Loss</SelectItem>
                  <SelectItem value="None" className="text-white focus:bg-slate-700 focus:text-white">No result (friendlies)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="scoreUser" className="text-slate-200">Your score</Label>
              <Input
                id="scoreUser"
                type="number"
                min={0}
                placeholder="Optional"
                value={scoreUser}
                onChange={handleText(setScoreUser)}
                className={inputClass}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scoreOpponent" className="text-slate-200">Their score</Label>
              <Input
                id="scoreOpponent"
                type="number"
                min={0}
                placeholder="Optional"
                value={scoreOpponent}
                onChange={handleText(setScoreOpponent)}
                className={inputClass}
              />
            </div>
          </div>
          <p className="text-slate-500 text-xs -mt-2">
            Leave both scores empty if you didn't keep score. Sets with no result don't count toward your win rate.
          </p>

          {error && (
            <p role="alert" className="rounded-md border border-red-800 bg-red-950/50 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={createSet.isPending}
              className="text-slate-400 hover:text-white hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createSet.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {createSet.isPending ? "Saving..." : "Add Match"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
