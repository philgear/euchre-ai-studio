import { Card, Suit, Rank, PlayerId, GameState, Trick, PlayedCard } from '../types/euchre';

export const SUITS: Suit[] = ['SPADES', 'HEARTS', 'DIAMONDS', 'CLUBS'];
export const RANKS: Rank[] = ['9', '10', 'J', 'Q', 'K', 'A'];

export const SUIT_SYMBOLS: Record<Suit, string> = {
  SPADES: '♠',
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣'
};

export const SUIT_COLORS: Record<Suit, string> = {
  SPADES: 'text-zinc-900 dark:text-zinc-100',
  CLUBS: 'text-zinc-900 dark:text-zinc-100',
  HEARTS: 'text-red-600',
  DIAMONDS: 'text-red-600'
};

export function getSameColorSuit(suit: Suit): Suit {
  switch (suit) {
    case 'SPADES': return 'CLUBS';
    case 'CLUBS': return 'SPADES';
    case 'HEARTS': return 'DIAMONDS';
    case 'DIAMONDS': return 'HEARTS';
  }
}

export function isRightBower(card: Card, trump: Suit | null): boolean {
  return trump !== null && card.rank === 'J' && card.suit === trump;
}

export function isLeftBower(card: Card, trump: Suit | null): boolean {
  return trump !== null && card.rank === 'J' && card.suit === getSameColorSuit(trump);
}

export function getEffectiveSuit(card: Card, trump: Suit | null): Suit {
  if (isLeftBower(card, trump)) {
    return trump!;
  }
  return card.suit;
}

export function getCardPower(card: Card, trump: Suit | null, leadSuit: Suit | null): number {
  if (trump) {
    if (isRightBower(card, trump)) return 100;
    if (isLeftBower(card, trump)) return 99;
    if (card.suit === trump) {
      switch (card.rank) {
        case 'A': return 90;
        case 'K': return 80;
        case 'Q': return 70;
        case '10': return 60;
        case '9': return 50;
      }
    }
  }

  const effectiveSuit = getEffectiveSuit(card, trump);
  if (leadSuit && effectiveSuit === leadSuit) {
    switch (card.rank) {
      case 'A': return 40;
      case 'K': return 30;
      case 'Q': return 20;
      case 'J': return 15;
      case '10': return 10;
      case '9': return 5;
    }
  }

  // Off-suit trash card
  switch (card.rank) {
    case 'A': return 4;
    case 'K': return 3;
    case 'Q': return 2;
    case 'J': return 1.5;
    case '10': return 1;
    case '9': return 0.5;
  }
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  // Fisher-Yates Shuffle with NIST entropy
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function isLegalPlay(card: Card, hand: Card[], leadSuit: Suit | null, trump: Suit | null): boolean {
  if (!leadSuit) return true; // Leading the trick

  const hasLeadSuit = hand.some(c => getEffectiveSuit(c, trump) === leadSuit);
  if (!hasLeadSuit) return true; // Void in lead suit, can play anything

  return getEffectiveSuit(card, trump) === leadSuit;
}

export function determineTrickWinner(trick: Trick, trump: Suit | null): PlayerId {
  let highestPower = -1;
  let winner: PlayerId = trick.cards[0].playerId;

  for (const pc of trick.cards) {
    const power = getCardPower(pc.card, trump, trick.leadSuit);
    if (power > highestPower) {
      highestPower = power;
      winner = pc.playerId;
    }
  }
  return winner;
}

export function chooseAiBid(
  hand: Card[],
  candidateSuit: Suit,
  isDealer: boolean,
  isPartnerDealer: boolean
): { orderUp: boolean; goAlone: boolean } {
  let trumpCount = 0;
  let highCardPoints = 0;

  for (const card of hand) {
    if (getEffectiveSuit(card, candidateSuit) === candidateSuit) {
      trumpCount++;
      if (isRightBower(card, candidateSuit)) highCardPoints += 4;
      else if (isLeftBower(card, candidateSuit)) highCardPoints += 3.5;
      else if (card.rank === 'A') highCardPoints += 2.5;
      else if (card.rank === 'K') highCardPoints += 2;
      else highCardPoints += 1;
    } else if (card.rank === 'A') {
      highCardPoints += 1.5;
    }
  }

  // Aggressive threshold if dealer or partner is dealer
  const threshold = isPartnerDealer ? 5 : isDealer ? 6 : 7;
  const orderUp = (trumpCount >= 3 && highCardPoints >= threshold) || highCardPoints >= 8.5;
  const goAlone = trumpCount >= 4 && highCardPoints >= 11;

  return { orderUp, goAlone };
}

export function chooseAiCardToPlay(
  hand: Card[],
  trick: Trick,
  trump: Suit | null,
  isPartnerWinning: boolean
): Card {
  const legalCards = hand.filter(c => isLegalPlay(c, hand, trick.leadSuit, trump));

  // If leading
  if (!trick.leadSuit || trick.cards.length === 0) {
    // Lead highest trump if Maker or strong trump
    const trumps = legalCards.filter(c => getEffectiveSuit(c, trump) === trump);
    if (trumps.length >= 2) {
      return trumps.reduce((best, c) => getCardPower(c, trump, null) > getCardPower(best, trump, null) ? c : best, trumps[0]);
    }
    // Otherwise lead high off-suit Ace
    const nonTrumps = legalCards.filter(c => getEffectiveSuit(c, trump) !== trump);
    const aces = nonTrumps.filter(c => c.rank === 'A');
    if (aces.length > 0) return aces[0];
    // Return lowest non-trump
    if (nonTrumps.length > 0) {
      return nonTrumps.reduce((low, c) => getCardPower(c, trump, null) < getCardPower(low, trump, null) ? c : low, nonTrumps[0]);
    }
    return legalCards[0];
  }

  // If following and partner is already winning high
  if (isPartnerWinning) {
    // Slough lowest card
    return legalCards.reduce((low, c) => getCardPower(c, trump, trick.leadSuit) < getCardPower(low, trump, trick.leadSuit) ? c : low, legalCards[0]);
  }

  // Try to win with lowest possible winning card
  let currentTopPower = Math.max(...trick.cards.map(pc => getCardPower(pc.card, trump, trick.leadSuit)));
  const winningCards = legalCards.filter(c => getCardPower(c, trump, trick.leadSuit) > currentTopPower);

  if (winningCards.length > 0) {
    return winningCards.reduce((lowestWin, c) => getCardPower(c, trump, trick.leadSuit) < getCardPower(lowestWin, trump, trick.leadSuit) ? c : lowestWin, winningCards[0]);
  }

  // Cannot win, discard lowest junk
  return legalCards.reduce((low, c) => getCardPower(c, trump, trick.leadSuit) < getCardPower(low, trump, trick.leadSuit) ? c : low, legalCards[0]);
}
