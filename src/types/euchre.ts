export type Suit = 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';
export type Rank = '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type PlayerId = 0 | 1 | 2 | 3; // 0: You (South), 1: West, 2: North (Partner), 3: East

export interface Player {
  id: PlayerId;
  name: string;
  isHuman: boolean;
  hand: Card[];
  team: 0 | 1; // Team 0 (You & Partner) vs Team 1 (West & East)
}

export type GamePhase = 
  | 'DEALING'
  | 'BID_ROUND_1'   // Order up or pass the turned card
  | 'DEALER_DISCARD'// Dealer picks up turned card and discards 1
  | 'BID_ROUND_2'   // Name trump or pass (if round 1 passed)
  | 'PLAYING_TRICK' // Active trick play
  | 'TRICK_SUMMARY' // Trick winner announced
  | 'HAND_SUMMARY'  // Hand scored
  | 'GAME_OVER';    // 10 points reached

export interface PlayedCard {
  playerId: PlayerId;
  card: Card;
}

export interface Trick {
  leadSuit: Suit | null;
  cards: PlayedCard[];
  winner: PlayerId | null;
}

export interface GameState {
  deck: Card[];
  players: Player[];
  dealer: PlayerId;
  currentTurn: PlayerId;
  phase: GamePhase;
  upCard: Card | null;
  trumpSuit: Suit | null;
  makerPlayer: PlayerId | null;
  isGoingAlone: boolean;
  alonePlayer: PlayerId | null;
  currentTrick: Trick;
  trickHistory: Trick[];
  tricksWon: [number, number]; // [Team 0, Team 1]
  scores: [number, number];    // [Team 0, Team 1]
  messageLog: string[];
}
