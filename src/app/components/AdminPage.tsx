import { useState } from "react";
import type { ChangeEvent, SyntheticEvent } from "react";
import {
  Alert,
  Box,
  MenuItem,
  Button,
  Card,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ArrowBack,
  AdminPanelSettings,
  Delete,
  Edit,
} from "@mui/icons-material";
import { useNavigate } from "@tanstack/react-router";
import {
  useAdminUsers,
  useAdminSets,
  useAdminReplays,
  useDeleteUser,
  useDeleteSet,
  useDeleteReplay,
  useUpdateSet,
} from "../hooks/useAdmin";
import type { AdminSet, UpdateSetRequest } from "../hooks/useAdmin";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { stagesById } from "../stages";
import { checkSetInput } from "../types/sets";
import type { MatchResult } from "../types/sets";

// ─── Styles (match the Dashboard) ─────────────────────────────────────────────

const cardSx = {
  border: "1px solid #1e293b",
  bgcolor: "rgba(15, 23, 42, 0.9)",
  backdropFilter: "blur(8px)",
};

const headCellSx = { color: "#94a3b8", borderColor: "#1e293b", fontWeight: 600 };
const cellSx = { color: "#e2e8f0", borderColor: "#1e293b" };
const mutedCellSx = { color: "#94a3b8", borderColor: "#1e293b" };

const dialogPaperSx = { bgcolor: "#0f172a", color: "white", border: "1px solid #334155" };

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    color: "#e2e8f0",
    "& fieldset": { borderColor: "#334155" },
    "&:hover fieldset": { borderColor: "#475569" },
    "&.Mui-focused fieldset": { borderColor: "#ef4444" },
  },
  "& .MuiInputLabel-root": { color: "#94a3b8" },
  "& .MuiInputLabel-root.Mui-focused": { color: "#f87171" },
};

const statusColors: Record<string, { bgcolor: string; color: string }> = {
  Complete: { bgcolor: "#14532d", color: "#bbf7d0" },
  Failed: { bgcolor: "#7f1d1d", color: "#fecaca" },
  Pending: { bgcolor: "#334155", color: "#cbd5e1" },
  Processing: { bgcolor: "#1e3a8a", color: "#bfdbfe" },
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function stageName(stageId: number | null) {
  if (stageId === null) return "—";
  return stagesById[stageId]?.name ?? `Stage ${stageId}`;
}

// Turns an ISO date into the yyyy-mm-dd a date input expects
function toDateInput(value: string) {
  return new Date(value).toISOString().slice(0, 10);
}

// What the delete confirmation dialog is about to delete
interface PendingDelete {
  kind: "user" | "set" | "replay";
  id: string;
  label: string;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AdminPage() {
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const [tab, setTab] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [editingSet, setEditingSet] = useState<AdminSet | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const users = useAdminUsers();
  const sets = useAdminSets();
  const replays = useAdminReplays();

  const deleteUser = useDeleteUser();
  const deleteSet = useDeleteSet();
  const deleteReplay = useDeleteReplay();

  function goToDashboard() {
    navigate({ to: "/dashboard" });
  }

  function handleTabChange(_event: SyntheticEvent, value: number) {
    setTab(value);
    setActionError(null);
  }

  function closeDeleteDialog() {
    setPendingDelete(null);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setActionError(null);
    try {
      if (pendingDelete.kind === "user") await deleteUser.mutateAsync(pendingDelete.id);
      if (pendingDelete.kind === "set") await deleteSet.mutateAsync(pendingDelete.id);
      if (pendingDelete.kind === "replay") await deleteReplay.mutateAsync(pendingDelete.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Delete failed");
    }
    setPendingDelete(null);
  }

  const deleting = deleteUser.isPending || deleteSet.isPending || deleteReplay.isPending;

  const deleteWarning =
    pendingDelete?.kind === "user"
      ? "This permanently deletes the user and all of their sets, replays and replay files. It can't be undone."
      : pendingDelete?.kind === "replay"
      ? "This permanently deletes the replay and its files from storage. It can't be undone."
      : "This permanently deletes the set. It can't be undone.";

  return (
    <Box sx={{ minHeight: "100vh", width: "100%", background: "linear-gradient(to bottom right, #020617, #0f172a, #020617)" }}>
      {/* Header */}
      <Box component="header" sx={{ borderBottom: "1px solid #1e293b", bgcolor: "rgba(15,23,42,0.8)", backdropFilter: "blur(8px)" }}>
        <Container maxWidth="lg" sx={{ py: 2, display: "flex", alignItems: "center", gap: 2 }}>
          <Button
            onClick={goToDashboard}
            startIcon={<ArrowBack />}
            sx={{ color: "#94a3b8", "&:hover": { color: "white", bgcolor: "#1e293b" } }}
          >
            Dashboard
          </Button>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <AdminPanelSettings sx={{ color: "#ef4444" }} />
            <Typography variant="h5" sx={{ color: "white", fontWeight: "bold" }}>Admin</Typography>
          </Box>
          <Typography variant="body2" sx={{ ml: "auto", color: "#94a3b8" }}>
            Signed in as {currentUser?.email}
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Tabs
          value={tab}
          onChange={handleTabChange}
          sx={{
            mb: 3,
            "& .MuiTab-root": { color: "#94a3b8", textTransform: "none", fontWeight: 600 },
            "& .Mui-selected": { color: "#f87171 !important" },
            "& .MuiTabs-indicator": { bgcolor: "#ef4444" },
          }}
        >
          <Tab label={`Users${users.data ? ` (${users.data.length})` : ""}`} />
          <Tab label={`Sets${sets.data ? ` (${sets.data.length})` : ""}`} />
          <Tab label={`Replays${replays.data ? ` (${replays.data.length})` : ""}`} />
        </Tabs>

        {actionError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
            {actionError}
          </Alert>
        )}

        {/* ── Users ── */}
        {tab === 0 && (
          <Card sx={cardSx}>
            <LoadState isLoading={users.isLoading} error={users.error} empty={users.data?.length === 0} emptyText="No users." />
            {users.data && users.data.length > 0 && (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headCellSx}>Email</TableCell>
                      <TableCell sx={headCellSx}>Role</TableCell>
                      <TableCell sx={headCellSx}>Connect code</TableCell>
                      <TableCell sx={headCellSx}>Sets</TableCell>
                      <TableCell sx={headCellSx}>Replays</TableCell>
                      <TableCell sx={headCellSx}>Joined</TableCell>
                      <TableCell sx={headCellSx} align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.data.map((user) => {
                      const isMe = user.id === currentUser?.userId;
                      return (
                        <TableRow key={user.id} sx={{ "&:hover": { bgcolor: "rgba(30,41,59,0.5)" } }}>
                          <TableCell sx={cellSx}>
                            {user.email}
                            {isMe && <Typography component="span" sx={{ ml: 1, color: "#64748b", fontSize: 12 }}>(you)</Typography>}
                          </TableCell>
                          <TableCell sx={cellSx}>
                            <Chip
                              label={user.role}
                              size="small"
                              sx={user.role === "Admin" ? { bgcolor: "#7f1d1d", color: "#fecaca" } : { bgcolor: "#334155", color: "#cbd5e1" }}
                            />
                          </TableCell>
                          <TableCell sx={mutedCellSx}>{user.connectCode ?? "—"}</TableCell>
                          <TableCell sx={mutedCellSx}>{user.setCount}</TableCell>
                          <TableCell sx={mutedCellSx}>{user.replayCount}</TableCell>
                          <TableCell sx={mutedCellSx}>{formatDate(user.createdAt)}</TableCell>
                          <TableCell sx={cellSx} align="right">
                            <Tooltip title={isMe ? "You can't delete your own account" : "Delete user"}>
                              <span>
                                <IconButton
                                  aria-label={`Delete user ${user.email}`}
                                  disabled={isMe}
                                  onClick={() => setPendingDelete({ kind: "user", id: user.id, label: user.email })}
                                  sx={{ color: "#f87171", "&.Mui-disabled": { color: "#334155" } }}
                                >
                                  <Delete fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        )}

        {/* ── Sets ── */}
        {tab === 1 && (
          <Card sx={cardSx}>
            <LoadState isLoading={sets.isLoading} error={sets.error} empty={sets.data?.length === 0} emptyText="No sets." />
            {sets.data && sets.data.length > 0 && (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headCellSx}>Date</TableCell>
                      <TableCell sx={headCellSx}>User</TableCell>
                      <TableCell sx={headCellSx}>Opponent</TableCell>
                      <TableCell sx={headCellSx}>Tournament</TableCell>
                      <TableCell sx={headCellSx}>Round</TableCell>
                      <TableCell sx={headCellSx}>Score</TableCell>
                      <TableCell sx={headCellSx}>Source</TableCell>
                      <TableCell sx={headCellSx} align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sets.data.map((set) => (
                      <TableRow key={set.id} sx={{ "&:hover": { bgcolor: "rgba(30,41,59,0.5)" } }}>
                        <TableCell sx={mutedCellSx}>{formatDate(set.playedAt)}</TableCell>
                        <TableCell sx={mutedCellSx}>{set.userEmail}</TableCell>
                        <TableCell sx={cellSx}>{set.opponentTag}</TableCell>
                        <TableCell sx={mutedCellSx}>{set.tournamentName ?? "—"}</TableCell>
                        <TableCell sx={mutedCellSx}>{set.roundName ?? "—"}</TableCell>
                        <TableCell sx={cellSx}>
                          {set.scoreUser === null ? "—" : `${set.scoreUser}-${set.scoreOpponent}`}{" "}
                          <Typography component="span" sx={{ color: set.result === "Win" ? "#4ade80" : set.result === "Loss" ? "#f87171" : "#94a3b8", fontSize: 12, fontWeight: 600 }}>
                            {set.result === "Win" ? "W" : set.result === "Loss" ? "L" : "No result"}
                          </Typography>
                        </TableCell>
                        <TableCell sx={mutedCellSx}>{set.source === "Startgg" ? "start.gg" : set.source}</TableCell>
                        <TableCell sx={cellSx} align="right">
                          <Tooltip title="Edit set">
                            <IconButton aria-label={`Edit set vs ${set.opponentTag}`} onClick={() => setEditingSet(set)} sx={{ color: "#94a3b8" }}>
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete set">
                            <IconButton
                              aria-label={`Delete set vs ${set.opponentTag}`}
                              onClick={() => setPendingDelete({ kind: "set", id: set.id, label: `${set.userEmail} vs ${set.opponentTag}${set.scoreUser === null ? "" : ` (${set.scoreUser}-${set.scoreOpponent})`}` })}
                              sx={{ color: "#f87171" }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        )}

        {/* ── Replays ── */}
        {tab === 2 && (
          <Card sx={cardSx}>
            <LoadState isLoading={replays.isLoading} error={replays.error} empty={replays.data?.length === 0} emptyText="No replays." />
            {replays.data && replays.data.length > 0 && (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headCellSx}>Uploaded</TableCell>
                      <TableCell sx={headCellSx}>User</TableCell>
                      <TableCell sx={headCellSx}>Status</TableCell>
                      <TableCell sx={headCellSx}>Stage</TableCell>
                      <TableCell sx={headCellSx}>Played</TableCell>
                      <TableCell sx={headCellSx} align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {replays.data.map((replay) => (
                      <TableRow key={replay.id} sx={{ "&:hover": { bgcolor: "rgba(30,41,59,0.5)" } }}>
                        <TableCell sx={mutedCellSx}>{formatDate(replay.uploadedAt)}</TableCell>
                        <TableCell sx={mutedCellSx}>{replay.userEmail}</TableCell>
                        <TableCell sx={cellSx}>
                          <Tooltip title={replay.failureReason ?? ""}>
                            <Chip label={replay.status} size="small" sx={statusColors[replay.status] ?? statusColors.Pending} />
                          </Tooltip>
                        </TableCell>
                        <TableCell sx={mutedCellSx}>{stageName(replay.stageId)}</TableCell>
                        <TableCell sx={mutedCellSx}>{formatDate(replay.playedAt)}</TableCell>
                        <TableCell sx={cellSx} align="right">
                          <Tooltip title="Delete replay">
                            <IconButton
                              aria-label={`Delete replay uploaded ${formatDate(replay.uploadedAt)}`}
                              onClick={() => setPendingDelete({ kind: "replay", id: replay.id, label: `${replay.userEmail}, uploaded ${formatDate(replay.uploadedAt)}` })}
                              sx={{ color: "#f87171" }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        )}
      </Container>

      {/* Delete confirmation */}
      <Dialog open={pendingDelete !== null} onClose={closeDeleteDialog} slotProps={{ paper: { sx: dialogPaperSx } }}>
        <DialogTitle>Delete {pendingDelete?.kind}?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "#cbd5e1", mb: 1 }}>{pendingDelete?.label}</DialogContentText>
          <DialogContentText sx={{ color: "#94a3b8", fontSize: 14 }}>{deleteWarning}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog} disabled={deleting} sx={{ color: "#94a3b8" }}>Cancel</Button>
          <Button onClick={confirmDelete} disabled={deleting} variant="contained" sx={{ bgcolor: "#dc2626", "&:hover": { bgcolor: "#b91c1c" } }}>
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit set */}
      {editingSet && (
        <EditSetDialog set={editingSet} onClose={() => setEditingSet(null)} />
      )}
    </Box>
  );
}

// ─── Loading / error / empty message for a table ──────────────────────────────

function LoadState({ isLoading, error, empty, emptyText }: { isLoading: boolean; error: Error | null; empty: boolean; emptyText: string }) {
  if (isLoading) {
    return <Typography sx={{ p: 4, color: "#94a3b8", textAlign: "center" }}>Loading...</Typography>;
  }
  if (error) {
    return <Typography sx={{ p: 4, color: "#f87171", textAlign: "center" }}>{error.message}</Typography>;
  }
  if (empty) {
    return <Typography sx={{ p: 4, color: "#94a3b8", textAlign: "center" }}>{emptyText}</Typography>;
  }
  return null;
}

// ─── Edit set dialog ──────────────────────────────────────────────────────────

function EditSetDialog({ set, onClose }: { set: AdminSet; onClose: () => void }) {
  const updateSet = useUpdateSet();
  const [opponentTag, setOpponentTag] = useState(set.opponentTag);
  const [tournamentName, setTournamentName] = useState(set.tournamentName ?? "");
  const [roundName, setRoundName] = useState(set.roundName ?? "");
  const [result, setResult] = useState<string>(set.result ?? "None");
  const [scoreUser, setScoreUser] = useState(set.scoreUser === null ? "" : String(set.scoreUser));
  const [scoreOpponent, setScoreOpponent] = useState(set.scoreOpponent === null ? "" : String(set.scoreOpponent));
  const [playedAt, setPlayedAt] = useState(toDateInput(set.playedAt));
  const [error, setError] = useState<string | null>(null);

  function handleChange(setter: (value: string) => void) {
    return function (event: ChangeEvent<HTMLInputElement>) {
      setter(event.target.value);
    };
  }

  async function save() {
    setError(null);
    const chosenResult: MatchResult | null = result === "None" ? null : (result as MatchResult);
    const checked = checkSetInput(opponentTag, scoreUser, scoreOpponent, chosenResult);
    if (checked.error) {
      setError(checked.error);
      return;
    }

    const request: UpdateSetRequest = {
      opponentTag: opponentTag.trim(),
      tournamentName: tournamentName.trim() === "" ? null : tournamentName.trim(),
      roundName: roundName.trim() === "" ? null : roundName.trim(),
      result: chosenResult,
      scoreUser: checked.scoreUser,
      scoreOpponent: checked.scoreOpponent,
      playedAt: new Date(`${playedAt}T12:00:00`).toISOString(),
    };

    try {
      await updateSet.mutateAsync({ id: set.id, request });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" slotProps={{ paper: { sx: dialogPaperSx } }}>
      <DialogTitle>Edit set</DialogTitle>
      <DialogContent>
        <Typography sx={{ color: "#94a3b8", fontSize: 14, mb: 2 }}>Owner: {set.userEmail}</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "1fr 1fr" }}>
          <TextField label="Opponent tag" value={opponentTag} onChange={handleChange(setOpponentTag)} sx={{ ...fieldSx, gridColumn: "1 / -1" }} required />
          <TextField label="Tournament" value={tournamentName} onChange={handleChange(setTournamentName)} sx={fieldSx} helperText="Leave empty for none" slotProps={{ formHelperText: { sx: { color: "#64748b" } } }} />
          <TextField label="Round" value={roundName} onChange={handleChange(setRoundName)} sx={fieldSx} />
          <TextField select label="Result" value={result} onChange={handleChange(setResult)} sx={{ ...fieldSx, gridColumn: "1 / -1" }}>
            <MenuItem value="Win">Win</MenuItem>
            <MenuItem value="Loss">Loss</MenuItem>
            <MenuItem value="None">No result (e.g. friendlies)</MenuItem>
          </TextField>
          <TextField label="Your score" type="number" value={scoreUser} onChange={handleChange(setScoreUser)} sx={fieldSx} slotProps={{ htmlInput: { min: 0 } }} />
          <TextField label="Opponent score" type="number" value={scoreOpponent} onChange={handleChange(setScoreOpponent)} sx={fieldSx} slotProps={{ htmlInput: { min: 0 } }} />
          <TextField label="Date" type="date" value={playedAt} onChange={handleChange(setPlayedAt)} sx={fieldSx} slotProps={{ inputLabel: { shrink: true } }} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={updateSet.isPending} sx={{ color: "#94a3b8" }}>Cancel</Button>
        <Button onClick={save} disabled={updateSet.isPending} variant="contained" sx={{ bgcolor: "#dc2626", "&:hover": { bgcolor: "#b91c1c" } }}>
          {updateSet.isPending ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
