// src/app/components/Dashboard.tsx
import { useState } from 'react';
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import {
  EmojiEvents as Trophy,
  TrendingUp,
  TrendingDown,
  Add as Plus,
  Download,
  Logout as LogOut,
  Person as User,
  SportsEsports as Gamepad2,
  BarChart as BarChart3,
  CalendarMonth as Calendar,
  GpsFixed as Target,
  PlayArrow as Play,
  Upload,
  FormatListBulleted as MatchesIcon,
} from '@mui/icons-material';
import { useNavigate } from '@tanstack/react-router';
import { useAuth } from '../hooks/useAuth';
import { AddMatchForm } from './AddMatchForm';
import { Analytics } from './Analytics';
import { ImportStartGGModal } from './ImportStartGGModal';
import { GameViewer } from './GameViewer';
import { UploadSlpModal } from './UploadSlpModal';
import { useLogout } from '../hooks/useLogout';
import { SetRecord, isWin, hasResult, formatScore, winPct, MatchSource } from '../types/sets';
import { useSets } from '../hooks/useSets';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useAnalytics } from '../hooks/useAnalytics';
import type { WinLossGroup } from '../hooks/useAnalytics';
import { ProfileDialog } from './ProfileDialog';

// Small label on each card saying where its numbers come from
function SourceLabel({ source }: { source: 'sets' | 'replays' }) {
  return (
    <Typography
      variant="caption"
      sx={{
        display: 'inline-block',
        mb: 1,
        px: 1,
        py: 0.25,
        borderRadius: 1,
        bgcolor: source === 'sets' ? 'rgba(59,130,246,0.12)' : 'rgba(168,85,247,0.12)',
        color: source === 'sets' ? '#93c5fd' : '#d8b4fe',
      }}
    >
      {source === 'sets' ? 'From your sets' : 'From your replays'}
    </Typography>
  );
}

// Highest win rate first; on a tie, the matchup with more games
function bestFirst(a: WinLossGroup, b: WinLossGroup) {
  return b.winRate - a.winRate || b.games - a.games;
}

const cardSx = {
  border: '1px solid #1e293b',
  bgcolor: 'rgba(15, 23, 42, 0.9)',
  backdropFilter: 'blur(8px)',
};

// Expects only sets with a result, newest first
function getStreak(sorted: SetRecord[]) {
  if (sorted.length === 0) {
    return 0;
  }
  let count = 0;
  for (const match of sorted) {
    if (match.result !== sorted[0].result) {
      break;
    }
    count++;
  }
  return count;
}

function newestFirst(a: SetRecord, b: SetRecord) {
  return b.playedAt.localeCompare(a.playedAt);
}

export function Dashboard() {
  
  const logoutMutation = useLogout();
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const isAdmin = currentUser?.role === 'Admin';
  const [showProfile, setShowProfile] = useState(false);

  // Main character and matchups come from replay analytics
  const { data: analytics } = useAnalytics();
  const hasReplayStats = !!analytics && analytics.gamesAnalyzed > 0;
  const mainCharacter = hasReplayStats && analytics.byCharacter.length > 0 ? analytics.byCharacter[0] : null;
  const matchups = hasReplayStats ? [...analytics.byOpponentCharacter].sort(bestFirst) : [];
  const hasMatchups = matchups.length >= 2; // best and worst need to be different characters
  const bestMatchup = hasMatchups ? matchups[0] : null;
  const worstMatchup = hasMatchups ? matchups[matchups.length - 1] : null;
  const replayHint = !analytics
    ? 'Loading replay stats...'
    : !analytics.hasConnectCode
    ? 'Set your connect code to see this'
    : hasReplayStats
    ? 'Upload more replays vs different characters to see this'
    : 'Upload replays to see this';

  const { data: sets } = useSets();
  const matches: SetRecord[] = sets ?? [];
  const sortedMatches = [...matches].sort(newestFirst);
  const totalSets = matches.length; // every set, friendlies included
  const decidedMatches = sortedMatches.filter(hasResult); // win rate and streak skip sets with no result
  const wins = decidedMatches.filter(isWin).length;
  const losses = decidedMatches.length - wins;
  const winRate = winPct(decidedMatches.length, wins);
  const recentMatches = sortedMatches.slice(0, 5);

  const hasSets = decidedMatches.length > 0;
  const currentStreak = getStreak(decidedMatches);
  const streakIsWin = decidedMatches.length > 0 && decidedMatches[0].result === 'Win';
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showGameViewer, setShowGameViewer] = useState(false);
  const [showUploadSlp, setShowUploadSlp] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const handleLogout = () => {
    logoutMutation.mutate();
    navigate({ to: '/login' });
  };

  function handleOpenAdmin() {
    navigate({ to: '/admin' });
  }

  function handleViewMatches() {
    navigate({ to: '/matches' });
  };

  if (showAnalytics) {
    return <Analytics onBack={() => setShowAnalytics(false)} />;
  }

  if (showGameViewer) {
    return <GameViewer onBack={() => setShowGameViewer(false)} />;
  }

  return (
    <Box sx={{ minHeight: '100vh', width: '100%', background: 'linear-gradient(to bottom right, #020617, #0f172a, #020617)', position: 'relative' }}>
      {/* Grid pattern */}
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          opacity: 0.05,
          backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`,
          backgroundSize: '50px 50px',
        }}
      />

      {/* Header */}
      <Box component="header" sx={{ position: 'relative', zIndex: 10, borderBottom: '1px solid #1e293b', bgcolor: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(8px)' }}>
        <Container maxWidth="lg" sx={{ py: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ position: 'relative' }}>
                <Gamepad2 sx={{ width: 32, height: 32, color: '#ef4444' }} />
                <Trophy sx={{ width: 16, height: 16, color: '#facc15', position: 'absolute', top: -4, right: -4 }} />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold', lineHeight: 1.2 }}>
                  Melee Tracker
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                  Performance Analytics
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {isAdmin && (
                <Button
                  onClick={handleOpenAdmin}
                  size="small"
                  sx={{ color: '#f87171', border: '1px solid rgba(239,68,68,0.4)', '&:hover': { bgcolor: 'rgba(239,68,68,0.1)' } }}
                >
                  Admin
                </Button>
              )}
              <Box
                component="button"
                type="button"
                onClick={() => setShowProfile(true)}
                aria-label="Open profile and connect code settings"
                sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1, bgcolor: '#1e293b', borderRadius: 2, border: '1px solid transparent', cursor: 'pointer', '&:hover': { borderColor: '#334155' } }}
              >
                <User sx={{ width: 18, height: 18, color: '#94a3b8' }} />
                <Box sx={{ textAlign: 'left' }}>
                  <Typography variant="body2" sx={{ color: 'white', fontWeight: 500, lineHeight: 1.2 }}>
                    {currentUser?.email ?? ''}
                  </Typography>
                  <Typography variant="caption" sx={{ color: currentUser?.connectCode ? '#94a3b8' : '#f87171', lineHeight: 1.2 }}>
                    {currentUser?.connectCode ?? 'Set connect code'}
                  </Typography>
                </Box>
                {isAdmin && (
                  <Chip label="Admin" size="small" sx={{ height: 20, fontSize: 11, bgcolor: '#7f1d1d', color: '#fecaca' }} />
                )}
              </Box>
              <Button
                onClick={handleLogout}
                size="small"
                startIcon={<LogOut sx={{ width: 16, height: 16 }} />}
                sx={{ color: '#94a3b8', '&:hover': { color: 'white', bgcolor: '#1e293b' } }}
              >
                Logout
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Main */}
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 10, py: 4 }}>
        {/* Quick stats */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr 1fr' }, gap: 2, mb: 4 }}>
          <Card sx={cardSx}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>Total Matches</Typography>
              <SourceLabel source="sets" />
              <Typography variant="h4" sx={{ color: 'white', mb: 1 }}>{totalSets}</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#94a3b8' }}>
                <Calendar sx={{ width: 16, height: 16 }} />
                <Typography variant="body2">All time</Typography>
              </Box>
            </CardContent>
          </Card>

          <Card sx={cardSx}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>Win Rate</Typography>
              <SourceLabel source="sets" />
              <Typography variant="h4" sx={{ color: 'white', mb: 1 }}>{hasSets ? `${winRate}%` : '—'}</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#94a3b8' }}>
                <TrendingUp sx={{ width: 16, height: 16 }} />
                <Typography variant="body2">{wins} Wins - {losses} Losses</Typography>
              </Box>
            </CardContent>
          </Card>

          <Card sx={cardSx}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>Current Streak</Typography>
              <SourceLabel source="sets" />
              {hasSets ? (
                <>
                  <Typography variant="h4" sx={{ color: 'white', mb: 1 }}>
                    {currentStreak}
                    <Typography component="span" variant="h6" sx={{ ml: 0.5 }}>
                      {streakIsWin ? 'W' : 'L'}
                    </Typography>
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: streakIsWin ? '#4ade80' : '#f87171' }}>
                    {streakIsWin ? <TrendingUp sx={{ width: 16, height: 16 }} /> : <TrendingDown sx={{ width: 16, height: 16 }} />}
                    <Typography variant="body2">{streakIsWin ? 'On fire!' : 'Keep grinding'}</Typography>
                  </Box>
                </>
              ) : (
                <>
                  <Typography variant="h4" sx={{ color: 'white', mb: 1 }}>—</Typography>
                  <Typography variant="body2" sx={{ color: '#94a3b8' }}>Add or import sets to see this</Typography>
                </>
              )}
            </CardContent>
          </Card>

          <Card sx={cardSx}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>Main Character</Typography>
              <SourceLabel source="replays" />
              <Typography variant="h4" sx={{ color: 'white', mb: 1 }}>{mainCharacter ? mainCharacter.name : '—'}</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#94a3b8' }}>
                <Target sx={{ width: 16, height: 16 }} />
                <Typography variant="body2">
                  {mainCharacter ? `Most played (${mainCharacter.games} game${mainCharacter.games !== 1 ? 's' : ''})` : replayHint}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Box>

        {/* Action buttons */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4 }}>
          <Button variant="contained" startIcon={<Plus />} onClick={() => setShowAddMatch(true)} sx={{ bgcolor: '#dc2626', '&:hover': { bgcolor: '#b91c1c' } }}>
            Add Match
          </Button>
          <Button variant="outlined" startIcon={<Download />} onClick={() => setShowImportModal(true)} sx={{ borderColor: '#334155', bgcolor: '#1e293b', color: 'white', '&:hover': { bgcolor: '#334155', borderColor: '#334155' } }}>
            Import from start.gg
          </Button>
          <Button variant="outlined" startIcon={<MatchesIcon />} onClick={handleViewMatches} sx={{ borderColor: '#334155', bgcolor: '#1e293b', color: 'white', '&:hover': { bgcolor: '#334155', borderColor: '#334155' } }}>
            Matches
          </Button>
          <Button variant="outlined" startIcon={<BarChart3 />} onClick={() => setShowAnalytics(true)} sx={{ borderColor: '#334155', bgcolor: '#1e293b', color: 'white', '&:hover': { bgcolor: '#334155', borderColor: '#334155' } }}>
            View Analytics
          </Button>
          <Button variant="outlined" startIcon={<Play />} onClick={() => setShowGameViewer(true)} sx={{ borderColor: '#334155', bgcolor: '#1e293b', color: 'white', '&:hover': { bgcolor: '#334155', borderColor: '#334155' } }}>
            Watch Match
          </Button>
          <Button variant="contained" startIcon={<Upload />} onClick={() => setShowUploadSlp(true)} sx={{ bgcolor: '#dc2626', '&:hover': { bgcolor: '#b91c1c' } }}>
            Upload VOD
          </Button>
        </Box>

        {/* Matchup stats */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 3, mb: 4 }}>
          <Card sx={cardSx}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <TrendingUp sx={{ width: 20, height: 20, color: '#22c55e' }} />
                <Typography variant="h6" sx={{ color: 'white' }}>Best Matchup</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Your strongest opponent character</Typography>
              <SourceLabel source="replays" />
              {bestMatchup ? (
                <>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>vs {bestMatchup.name}</Typography>
                  <Typography variant="h6" sx={{ color: '#4ade80' }}>{bestMatchup.winRate}% ({bestMatchup.wins}W - {bestMatchup.losses}L)</Typography>
                  <Typography variant="body2" sx={{ color: '#94a3b8', mt: 1 }}>Keep capitalizing on this advantage</Typography>
                </>
              ) : (
                <>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>—</Typography>
                  <Typography variant="body2" sx={{ color: '#94a3b8', mt: 1 }}>{replayHint}</Typography>
                </>
              )}
            </CardContent>
          </Card>

          <Card sx={cardSx}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <TrendingDown sx={{ width: 20, height: 20, color: '#ef4444' }} />
                <Typography variant="h6" sx={{ color: 'white' }}>Needs Work</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Focus area for improvement</Typography>
              <SourceLabel source="replays" />
              {worstMatchup ? (
                <>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>vs {worstMatchup.name}</Typography>
                  <Typography variant="h6" sx={{ color: '#f87171' }}>{worstMatchup.winRate}% ({worstMatchup.wins}W - {worstMatchup.losses}L)</Typography>
                  <Typography variant="body2" sx={{ color: '#94a3b8', mt: 1 }}>Practice this matchup to improve</Typography>
                </>
              ) : (
                <>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>—</Typography>
                  <Typography variant="body2" sx={{ color: '#94a3b8', mt: 1 }}>{replayHint}</Typography>
                </>
              )}
            </CardContent>
          </Card>
        </Box>

        {/* Recent matches table */}
        <Card sx={cardSx}>
          <CardContent>
            <Typography variant="h6" sx={{ color: 'white' }}>Recent Matches</Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>Your last 5 recorded matches</Typography>

            <TableContainer component={Paper} sx={{ bgcolor: 'transparent', border: '1px solid #1e293b', boxShadow: 'none' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ '& .MuiTableCell-root': { borderColor: '#1e293b', color: '#cbd5e1' } }}>
                    <TableCell>Date</TableCell>
                    <TableCell>Opponent</TableCell>
                    <TableCell>Score</TableCell>
                    <TableCell>Result</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentMatches.map((match) => (
                    <TableRow
                      key={match.id}
                      sx={{
                        cursor: 'pointer',
                        '& .MuiTableCell-root': { borderColor: '#1e293b' },
                        '&:hover': { bgcolor: 'rgba(30,41,59,0.5)' },
                      }}
                    >
                      <TableCell sx={{ color: '#94a3b8' }}>
                        {new Date(match.playedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 500 }}>{match.opponentTag}</TableCell>
                      {/* <TableCell sx={{ color: '#cbd5e1' }}>
                        <Box component="span" sx={{ color: '#60a5fa' }}>{match.myCharacter}</Box> vs{' '}
                        <Box component="span" sx={{ color: '#c084fc' }}>{match.opponentCharacter}</Box>
                      </TableCell> */}
                      {/* <TableCell sx={{ color: '#94a3b8' }}>{match.stage}</TableCell> */}
                      <TableCell sx={{ color: '#cbd5e1' }}>{formatScore(match)}</TableCell>
                      <TableCell>
                        <Chip
                          label={match.result ?? 'No result'}
                          size="small"
                          sx={{
                            bgcolor: match.result === 'Win' ? '#14532d' : match.result === 'Loss' ? '#7f1d1d' : '#334155',
                            color: match.result === 'Win' ? '#bbf7d0' : match.result === 'Loss' ? '#fecaca' : '#cbd5e1',
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Button onClick={handleViewMatches} sx={{ color: '#f87171', '&:hover': { color: '#fca5a5', bgcolor: '#1e293b' } }}>
                View All Matches →
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>

      <AddMatchForm open={showAddMatch} onClose={() => setShowAddMatch(false)} />

      <ImportStartGGModal open={showImportModal} onClose={() => setShowImportModal(false)} />

      <UploadSlpModal open={showUploadSlp} onClose={() => setShowUploadSlp(false)} />
      <ProfileDialog open={showProfile} onClose={() => setShowProfile(false)} />
    </Box>
  );
}