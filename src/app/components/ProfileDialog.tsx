import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useSetConnectCode } from "../hooks/useSetConnectCode";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#1e293b",
    color: "white",
    "& fieldset": { borderColor: "#334155" },
    "&:hover fieldset": { borderColor: "#ef4444" },
    "&.Mui-focused fieldset": { borderColor: "#ef4444" },
  },
  "& .MuiInputLabel-root": { color: "#e2e8f0" },
  "& .MuiFormHelperText-root": { color: "#64748b" },
};

interface ProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileDialog({ open, onClose }: ProfileDialogProps) {
  const { data: currentUser } = useCurrentUser();
  const setConnectCode = useSetConnectCode();
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(false);

  // Start from the saved code each time the dialog opens
  useEffect(function () {
    if (open) {
      setCode(currentUser?.connectCode ?? "");
      setSaved(false);
      setConnectCode.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentUser?.connectCode]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setCode(event.target.value.toUpperCase());
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await setConnectCode.mutateAsync(code.trim());
      setSaved(true);
    } catch {
      // error is shown from setConnectCode.error
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { sx: { bgcolor: "#0f172a", color: "white", border: "1px solid #334155" } } }}
    >
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Profile</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: "#94a3b8", mb: 0.5 }}>Signed in as</Typography>
          <Typography sx={{ color: "white", mb: 3 }}>{currentUser?.email}</Typography>

          <TextField
            label="Slippi connect code"
            placeholder="ABC#123"
            value={code}
            onChange={handleChange}
            fullWidth
            autoFocus
            helperText="Used to work out which player is you in your replays. Leave empty to clear it."
            sx={fieldSx}
          />

          {setConnectCode.isError && (
            <Alert severity="error" sx={{ mt: 2 }}>{setConnectCode.error.message}</Alert>
          )}
          {saved && (
            <Alert severity="success" sx={{ mt: 2 }}>
              {code.trim() === "" ? "Connect code cleared." : "Connect code saved. Your replay stats will update."}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} sx={{ color: "#94a3b8" }}>
            {saved ? "Done" : "Cancel"}
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={setConnectCode.isPending}
            sx={{ bgcolor: "#dc2626", "&:hover": { bgcolor: "#b91c1c" } }}
          >
            {setConnectCode.isPending ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
