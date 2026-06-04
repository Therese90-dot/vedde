export type MatchStatus = 'upcoming' | 'live' | 'finished';

export type Match = {
  id: string;
  matchNumber: number;
  homeTeam: string;
  awayTeam: string;
  kickoffTime: string;
  groupName: string | null;
  venue: string;
  city: string;
  stage: string;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
};

export type Prediction = {
  id: string;
  matchId: string;
  userId: string;
  homeScore: number;
  awayScore: number;
  points: number | null;
  createdAt: string;
};

export type SavePredictionResult = {
  ok: boolean;
  message: string;
};

export type Group = {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  createdAt: string;
};

export type LeaderboardRow = {
  userId: string;
  displayName: string;
  points: number;
  exactHits: number;
};

export type Profile = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};

export type FavoriteTeam = {
  id: string;
  userId: string;
  teamName: string;
  createdAt: string;
};
