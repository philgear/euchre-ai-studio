# Euchre AI Studio 🃏

> **Classic 4-Player Midwest Trick-Taking Card Game with Gemini 3.7 Strategic Intelligence**

[![AI Studio Ready](https://img.shields.io/badge/AI_Studio-Compatible-blue?style=flat&logo=google)](https://aistudio.google.com/)
[![Gemini 3.7 Flash](https://img.shields.io/badge/AI-Gemini_3.7_Flash-yellow)](https://deepmind.google/technologies/gemini/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

---

## 🌟 Overview

**Euchre AI Studio** is an interactive, browser-native implementation of the legendary Midwestern 24-card trick-taking card game. Engineered for Google AI Studio and modern web browsers, it features a complete game engine with full **Right/Left Bower hierarchy**, intelligent bidding heuristics, and real-time **Google Gemini 3.7 Strategic AI Partner Coaching**.

---

## 🎮 Game Rules & Mechanics

* **The Deck**: Standard 24-card Euchre deck (`9, 10, Jack, Queen, King, Ace` in each suit).
* **Trump Bower Hierarchy**:
  1. **Right Bower**: Jack of the Trump Suit (Highest card).
  2. **Left Bower**: Jack of the Same-Color Suit as Trump (2nd highest, counts as Trump).
  3. **Ace, King, Queen, 10, 9** of the Trump Suit.
* **4 Players & Teams**:
  * **Team 0 (You & North AI Partner)** vs. **Team 1 (West & East Opponents)**.
* **Bidding & Going Alone**: Order up the turned card or name trump. Go alone for a 4-point march!
* **Scoring**:
  * Maker team wins 3-4 tricks: **1 point**.
  * Maker team sweeps all 5 tricks (March): **2 points** (or **4 points** if Going Alone).
  * Defending team euchres the makers: **2 points**.
  * First team to **10 points** wins the match.

---

## 🚀 Quickstart

```bash
# 1. Clone the repository
git clone https://github.com/philgear/euchre-ai-studio.git
cd euchre-ai-studio

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

---

## 🛠️ Tech Stack

* **Frontend**: React 19, TypeScript, Tailwind CSS
* **Icons**: Lucide Icons
* **AI Intelligence**: Google Gemini 3.7 Flash (`@google/genai`)
* **Deployment**: AI Studio App / Vite Static Bundle
