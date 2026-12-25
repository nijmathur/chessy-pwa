// Opening + counter curriculum (authored content from the Grandmaster Codex site).
// Each entry: strategy line (move-by-move with comments) + the counter line + a quiz prompt.
export interface OpeningMove { from: string; to: string; san: string; comment: string; }
export interface Opening {
  id: string; rank: number; name: string; popularity: number; side: string;
  movesStr: string; summary: string; coreIdea: string; traps: string; goldenRule: string;
  strategyIntro: string; strategyMoves: OpeningMove[];
  counterIntro: string; counterMoves: OpeningMove[];
  quizPly: number; quizPrompt: string; quizHint: string;
}
export const OPENINGS: Opening[] = [
 {
  "id": "sicilian",
  "rank": 1,
  "name": "Sicilian Defense",
  "popularity": 8.9,
  "side": "Black",
  "movesStr": "1.e4 c5",
  "summary": "Creates an asymmetrical, sharp fight for the initiative and queenside counterplay.",
  "coreIdea": "Black trades a flank c-pawn for White’s central d-pawn, gaining an extra central pawn and a half-open c-file for queenside pressure while fighting for the win from move one.",
  "traps": "In the Open Sicilian (2.Nf3, 3.d4), Black’s Najdorf (...a6, ...e5) and Dragon (...g6, ...Bg7) lines are packed with razor-sharp tactics and queenside sacrifices.",
  "goldenRule": "Sidestep Black’s heavy Open Sicilian theory with the Alapin Variation (2.c3!). You immediately prepare d4 to claim a clean classical pawn center.",
  "strategyIntro": "Watch how Black sets up the dynamic Najdorf Sicilian, trading on d4 and seizing central counterplay with ...e5.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White claims central space."
   },
   {
    "from": "c7",
    "to": "c5",
    "san": "1... c5",
    "comment": "The Sicilian Defense! Fighting for d4 asymmetrically."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "White prepares to open the center with d4."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "2... d6",
    "comment": "Controls e5 and opens the light-squared bishop."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4",
    "comment": "Open Sicilian—White challenges c5."
   },
   {
    "from": "c5",
    "to": "d4",
    "san": "3... cxd4",
    "comment": "Black swaps a wing pawn for White’s central d-pawn."
   },
   {
    "from": "f3",
    "to": "d4",
    "san": "4. Nxd4",
    "comment": "White centralizes the knight."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Develops with tempo against the e4 pawn."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "5. Nc3",
    "comment": "Defends e4."
   },
   {
    "from": "a7",
    "to": "a6",
    "san": "5... a6",
    "comment": "The famous Najdorf move—stops Bb5/Nb5 and prepares ...b5 or ...e5."
   },
   {
    "from": "f1",
    "to": "e2",
    "san": "6. Be2",
    "comment": "White develops quietly."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "6... e5!",
    "comment": "Black kicks the d4 knight and takes dynamic control of the center."
   }
  ],
  "counterIntro": "The Alapin Variation (2.c3!) sidesteps all of Black’s sharp Sicilian theory and builds a clean classical center.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens with e4."
   },
   {
    "from": "c7",
    "to": "c5",
    "san": "1... c5",
    "comment": "Black plays the Sicilian."
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "2. c3!",
    "comment": "The Alapin Counter! Prepares a full d4 pawn center without allowing an asymmetric trade."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "2... d5",
    "comment": "Black strikes back in the center immediately."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "3. exd5",
    "comment": "White captures."
   },
   {
    "from": "d8",
    "to": "d5",
    "san": "3... Qxd5",
    "comment": "Black recaptures with the queen."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "4. d4",
    "comment": "White establishes a clean central foothold."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Black develops."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Solid development, preparing Be2 and O-O."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "5... e6",
    "comment": "Black opens the dark-squared bishop."
   },
   {
    "from": "f1",
    "to": "e2",
    "san": "6. Be2",
    "comment": "White castles next with a smooth, harmonious classical position."
   }
  ],
  "quizPly": 2,
  "quizPrompt": "White to move: Sidestep Black’s sharp Sicilian theory by launching the Alapin Variation!",
  "quizHint": "Push your c-pawn one square to support a future d4 push."
 },
 {
  "id": "italian",
  "rank": 2,
  "name": "Italian Game",
  "popularity": 6.1,
  "side": "White",
  "movesStr": "1.e4 e5 2.Nf3 Nc6 3.Bc4",
  "summary": "Classical rapid development, aiming directly at Black’s vulnerable f7 square.",
  "coreIdea": "White develops the bishop to its most active diagonal (a2-g8) aiming at f7, then builds a strong pawn center with c3 and d4.",
  "traps": "Watch out for 4.Ng5 after 3...Nf6—White threatens the Fried Liver Attack (Nxf7!) if Black carelessly recaptures 5...Nxd5.",
  "goldenRule": "Meet 4.Ng5 with 4...d5! 5.exd5 Na5! (Polerio Defense). Never take on d5 with the knight—counterattack the c4 bishop for massive initiative.",
  "strategyIntro": "White builds a sweeping central pawn duo with c3 and d4 while keeping pressure on f7.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens the center."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black matches in the center."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacks e5."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Defends e5."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "3. Bc4",
    "comment": "The Italian Bishop targets f7."
   },
   {
    "from": "f8",
    "to": "c5",
    "san": "3... Bc5",
    "comment": "Giuoco Piano—Black mirrors."
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "4. c3",
    "comment": "Prepares the thematic d4 center push."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Black attacks e4."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "5. d4",
    "comment": "White strikes the center with tempo."
   },
   {
    "from": "e5",
    "to": "d4",
    "san": "5... exd4",
    "comment": "Black captures."
   },
   {
    "from": "c3",
    "to": "d4",
    "san": "6. cxd4",
    "comment": "White claims a powerful central duo."
   },
   {
    "from": "c5",
    "to": "b4",
    "san": "6... Bb4+",
    "comment": "Black gives check."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "7. Nc3",
    "comment": "White develops actively, keeping strong central initiative."
   }
  ],
  "counterIntro": "In the Two Knights Defense, Black neutralizes White’s aggressive 4.Ng5 with the sharp Polerio Counter (5...Na5!).",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Developing."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Defending e5."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "3. Bc4",
    "comment": "Italian Game."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "3... Nf6",
    "comment": "Two Knights Defense—immediately attacking e4."
   },
   {
    "from": "f3",
    "to": "g5",
    "san": "4. Ng5",
    "comment": "White attacks f7 twice."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "4... d5!",
    "comment": "Blocks the c4 bishop’s diagonal."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "5. exd5",
    "comment": "White captures."
   },
   {
    "from": "c6",
    "to": "a5",
    "san": "5... Na5!",
    "comment": "The Polerio Counter! Avoids the Fried Liver and attacks the c4 bishop."
   },
   {
    "from": "c4",
    "to": "b5",
    "san": "6. Bb5+",
    "comment": "White throws in a check."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "6... c6",
    "comment": "Black blocks and attacks the bishop again."
   },
   {
    "from": "d5",
    "to": "c6",
    "san": "7. dxc6",
    "comment": "White takes."
   },
   {
    "from": "b7",
    "to": "c6",
    "san": "7... bxc6",
    "comment": "Black opens lines and gains another tempo."
   },
   {
    "from": "b5",
    "to": "e2",
    "san": "8. Be2",
    "comment": "Bishop retreats."
   },
   {
    "from": "h7",
    "to": "h6",
    "san": "8... h6",
    "comment": "Kicking the g5 knight—Black has a roaring initiative for the pawn!"
   }
  ],
  "quizPly": 9,
  "quizPrompt": "Black to move: White just played 5.exd5. Avoid the Fried Liver trap and play the Polerio counter-move!",
  "quizHint": "Move your c6 knight to attack White’s bishop on c4."
 },
 {
  "id": "scandinavian",
  "rank": 3,
  "name": "Scandinavian Defense",
  "popularity": 6,
  "side": "Black",
  "movesStr": "1.e4 d5",
  "summary": "Immediately challenges White’s center to force an open, direct game.",
  "coreIdea": "Black trades off White’s e4 pawn on move one, tucks the queen safely on a5, and develops the light-squared bishop cleanly outside the pawn chain.",
  "traps": "If White plays passively, Black builds a rock-solid Caro-Kann-like pawn chain (...c6, ...e6) with zero bad bishops.",
  "goldenRule": "Exploit the early queen sortie! Gain tempos with Nc3, develop rapidly (Bc4, Nf3, Ne5), and launch a kingside space grab with g4 and h4.",
  "strategyIntro": "Black’s clean Scandinavian setup tucks the queen on a5 and activates the c8 bishop early.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "1... d5",
    "comment": "Scandinavian Defense—immediate central challenge."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "2. exd5",
    "comment": "White captures."
   },
   {
    "from": "d8",
    "to": "d5",
    "san": "2... Qxd5",
    "comment": "Black recaptures with the queen."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "White develops with tempo against the queen."
   },
   {
    "from": "d5",
    "to": "a5",
    "san": "3... Qa5",
    "comment": "The safest square—pinning the c3 knight and staying active."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "4. d4",
    "comment": "White claims the center."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Normal development."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Developing."
   },
   {
    "from": "c8",
    "to": "f5",
    "san": "5... Bf5",
    "comment": "Activating the light-squared bishop before ...e6."
   },
   {
    "from": "c1",
    "to": "d2",
    "san": "6. Bd2",
    "comment": "Preparing a discovered attack."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "6... c6",
    "comment": "Creates a retreat square on c7 for the queen."
   }
  ],
  "counterIntro": "Punish Black’s early queen moves by leaping into e5 and rolling forward with g4 and h4!",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "1... d5",
    "comment": "Scandinavian Defense."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "2. exd5",
    "comment": "Capture."
   },
   {
    "from": "d8",
    "to": "d5",
    "san": "2... Qxd5",
    "comment": "Queen comes out early."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Free development tempo!"
   },
   {
    "from": "d5",
    "to": "a5",
    "san": "3... Qa5",
    "comment": "Queen retreats."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "4. d4",
    "comment": "Taking the center."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Developing."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Controlling e5."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "5... c6",
    "comment": "Giving the queen an escape route."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "6. Bc4",
    "comment": "Eyeing f7."
   },
   {
    "from": "c8",
    "to": "f5",
    "san": "6... Bf5",
    "comment": "Black brings out the bishop."
   },
   {
    "from": "f3",
    "to": "e5",
    "san": "7. Ne5!",
    "comment": "Immediately attacking f7 and seizing the central outpost!"
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "7... e6",
    "comment": "Black blocks the diagonal."
   },
   {
    "from": "g2",
    "to": "g4",
    "san": "8. g4!",
    "comment": "Harassing the f5 bishop with tempo."
   },
   {
    "from": "f5",
    "to": "g6",
    "san": "8... Bg6",
    "comment": "Bishop retreats."
   },
   {
    "from": "h2",
    "to": "h4",
    "san": "9. h4!",
    "comment": "Threatening h5 to trap the bishop—White dominates the board."
   }
  ],
  "quizPly": 12,
  "quizPrompt": "White to move: Black just played 6...Bf5. Jump into the central outpost to pressure f7!",
  "quizHint": "Move your f3 knight forward to e5."
 },
 {
  "id": "french",
  "rank": 4,
  "name": "French Defense",
  "popularity": 5.6,
  "side": "Black",
  "movesStr": "1.e4 e6",
  "summary": "Builds a resilient pawn chain to absorb pressure and counterattack White’s center.",
  "coreIdea": "Black invites White to advance e5, then immediately attacks the base of White’s pawn chain on d4 with ...c5, ...Nc6, and ...Qb6.",
  "traps": "In the Advance Variation (3.e5), White’s d4 pawn can collapse rapidly if White forgets to defend b2 and d4 against ...Qb6.",
  "goldenRule": "Play the Tarrasch Variation (3.Nd2!). It avoids the Winawer pin (3...Bb4), keeps c3 available to support d4, and saddles Black with an isolated d5 pawn.",
  "strategyIntro": "Watch how Black hammers the d4 base of White’s pawn chain with ...c5, ...Nc6, and ...Qb6.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "1... e6",
    "comment": "French Defense—preparing ...d5."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "2. d4",
    "comment": "White builds a full center."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "2... d5",
    "comment": "Challenging e4."
   },
   {
    "from": "e4",
    "to": "e5",
    "san": "3. e5",
    "comment": "Advance Variation—gaining space."
   },
   {
    "from": "c7",
    "to": "c5",
    "san": "3... c5!",
    "comment": "Immediately striking the base of White’s pawn chain!"
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "4. c3",
    "comment": "Reinforcing d4."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "4... Nc6",
    "comment": "Adding more pressure to d4."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Defending d4."
   },
   {
    "from": "d8",
    "to": "b6",
    "san": "5... Qb6!",
    "comment": "Piling onto d4 and b2 simultaneously."
   }
  ],
  "counterIntro": "The Tarrasch Variation (3.Nd2!) keeps White’s structure ultra-flexible and leaves Black with an isolated d5 pawn.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "1... e6",
    "comment": "French Defense."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "2. d4",
    "comment": "Full center."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "2... d5",
    "comment": "Black challenges e4."
   },
   {
    "from": "b1",
    "to": "d2",
    "san": "3. Nd2!",
    "comment": "The Tarrasch! Defends e4 without blocking the c-pawn or allowing ...Bb4 pins."
   },
   {
    "from": "c7",
    "to": "c5",
    "san": "3... c5",
    "comment": "Black strikes the center."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "4. exd5",
    "comment": "White simplifies."
   },
   {
    "from": "e6",
    "to": "d5",
    "san": "4... exd5",
    "comment": "Black accepts an isolated d5 pawn."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Ngf3",
    "comment": "Developing cleanly."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "5... Nc6",
    "comment": "Black develops."
   },
   {
    "from": "f1",
    "to": "b5",
    "san": "6. Bb5",
    "comment": "Pinning the knight."
   },
   {
    "from": "f8",
    "to": "d6",
    "san": "6... Bd6",
    "comment": "Developing."
   },
   {
    "from": "d4",
    "to": "c5",
    "san": "7. dxc5",
    "comment": "Isolating d5 permanently."
   },
   {
    "from": "d6",
    "to": "c5",
    "san": "7... Bxc5",
    "comment": "Recapture."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "8. O-O",
    "comment": "White is castled and ready to blockade d4 and target the weak d5 pawn."
   }
  ],
  "quizPly": 4,
  "quizPrompt": "White to move: Meet the French Defense with the flexible Tarrasch Variation!",
  "quizHint": "Develop your b1 knight to d2 to defend e4 while keeping c3 free."
 },
 {
  "id": "caro-kann",
  "rank": 5,
  "name": "Caro-Kann Defense",
  "popularity": 4.5,
  "side": "Black",
  "movesStr": "1.e4 c6",
  "summary": "Prioritizes a rock-solid pawn structure and safe development for a strong endgame.",
  "coreIdea": "Unlike the French Defense, Black plays ...c6 before ...d5 so the light-squared bishop can escape cleanly to f5 or g4 before ...e6 is played.",
  "traps": "In classical lines, Black happily trades pieces toward an endgame where Black’s pawn structure has virtually zero weaknesses.",
  "goldenRule": "Play the Advance Variation (3.e5!) to grab space, cramp Black’s kingside, and force Black to fight for every inch of central territory.",
  "strategyIntro": "Black trades in the center and calmly develops the light-squared bishop outside the pawn chain.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "1... c6",
    "comment": "Caro-Kann Defense—preparing ...d5."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "2. d4",
    "comment": "White claims the center."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "2... d5",
    "comment": "Challenging e4."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Defending e4."
   },
   {
    "from": "d5",
    "to": "e4",
    "san": "3... dxe4",
    "comment": "Black opens the center."
   },
   {
    "from": "c3",
    "to": "e4",
    "san": "4. Nxe4",
    "comment": "White recaptures."
   },
   {
    "from": "c8",
    "to": "f5",
    "san": "4... Bf5",
    "comment": "The key Caro-Kann idea—developing the bishop actively!"
   },
   {
    "from": "e4",
    "to": "g3",
    "san": "5. Ng3",
    "comment": "Attacking the bishop."
   },
   {
    "from": "f5",
    "to": "g6",
    "san": "5... Bg6",
    "comment": "Safe retreat."
   },
   {
    "from": "h2",
    "to": "h4",
    "san": "6. h4",
    "comment": "Threatening h5."
   },
   {
    "from": "h7",
    "to": "h6",
    "san": "6... h6",
    "comment": "Creates a cozy hideout on h7—Black is rock-solid."
   }
  ],
  "counterIntro": "The Advance Short Variation (3.e5!) denies Black easy piece trades and grabs lasting kingside space.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "1... c6",
    "comment": "Caro-Kann."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "2. d4",
    "comment": "Full center."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "2... d5",
    "comment": "Challenging e4."
   },
   {
    "from": "e4",
    "to": "e5",
    "san": "3. e5!",
    "comment": "Advance Variation! Cramping Black’s kingside and denying Nf6."
   },
   {
    "from": "c8",
    "to": "f5",
    "san": "3... Bf5",
    "comment": "Black gets the bishop out."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "4. Nf3",
    "comment": "Short Variation—rapid, harmonious development."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "4... e6",
    "comment": "Solidifying d5."
   },
   {
    "from": "f1",
    "to": "e2",
    "san": "5. Be2",
    "comment": "Preparing to castle smoothly."
   },
   {
    "from": "c6",
    "to": "c5",
    "san": "5... c5",
    "comment": "Black tries to challenge d4."
   },
   {
    "from": "c1",
    "to": "e3",
    "san": "6. Be3",
    "comment": "Reinforcing d4 and fighting for dark-square control."
   }
  ],
  "quizPly": 4,
  "quizPrompt": "White to move: Don’t let Black trade into a comfortable structure—grab space with the Advance Variation!",
  "quizHint": "Push your e4 pawn forward to e5."
 },
 {
  "id": "queens-gambit",
  "rank": 6,
  "name": "Queen's Gambit",
  "popularity": 4,
  "side": "White",
  "movesStr": "1.d4 d5 2.c4",
  "summary": "Offers a flank pawn to gain central control and long-term positional pressure.",
  "coreIdea": "White uses the c-pawn to lure Black’s central d5 pawn away, aiming for central domination, open lines, and a long-term queenside squeeze.",
  "traps": "If Black accepts (2...dxc4) and greedily tries to hold the pawn with ...b5?, White smashes the queenside with a4! and Qf3.",
  "goldenRule": "Play the Slav Defense (2...c6!). It supports d5 without locking in your c8 bishop, allowing ...dxc4 and ...Bf5 with active piece play.",
  "strategyIntro": "White piles pressure onto d5 and sets up a classical positional squeeze.",
  "strategyMoves": [
   {
    "from": "d2",
    "to": "d4",
    "san": "1. d4",
    "comment": "White stakes a claim in the center."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "1... d5",
    "comment": "Black matches."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "2. c4",
    "comment": "Queen’s Gambit—attacking d5 with a flank pawn."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "2... e6",
    "comment": "Queen’s Gambit Declined."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Increasing pressure on d5."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "3... Nf6",
    "comment": "Defending d5."
   },
   {
    "from": "c1",
    "to": "g5",
    "san": "4. Bg5",
    "comment": "Pinning the f6 defender."
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "4... Be7",
    "comment": "Breaking the pin."
   },
   {
    "from": "e2",
    "to": "e3",
    "san": "5. e3",
    "comment": "Opening the f1 bishop."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "5... O-O",
    "comment": "Black castles."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "6. Nf3",
    "comment": "Controlling e5."
   },
   {
    "from": "b8",
    "to": "d7",
    "san": "6... Nbd7",
    "comment": "Supporting ...c5."
   },
   {
    "from": "a1",
    "to": "c1",
    "san": "7. Rc1",
    "comment": "Claiming the c-file for a classic queenside squeeze."
   }
  ],
  "counterIntro": "The Slav Defense (2...c6!) keeps Black’s light-squared bishop free to develop actively to f5.",
  "counterMoves": [
   {
    "from": "d2",
    "to": "d4",
    "san": "1. d4",
    "comment": "White opens."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "1... d5",
    "comment": "Black replies."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "2. c4",
    "comment": "Queen’s Gambit."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "2... c6!",
    "comment": "The Slav Defense! Supports d5 while keeping the c8 bishop’s diagonal open."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "3. Nf3",
    "comment": "Developing."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "3... Nf6",
    "comment": "Reinforcing d5."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "4. Nc3",
    "comment": "Developing."
   },
   {
    "from": "d5",
    "to": "c4",
    "san": "4... dxc4",
    "comment": "Black captures at the right moment."
   },
   {
    "from": "a2",
    "to": "a4",
    "san": "5. a4",
    "comment": "White prevents ...b5."
   },
   {
    "from": "c8",
    "to": "f5",
    "san": "5... Bf5!",
    "comment": "Active development of the light-squared bishop!"
   },
   {
    "from": "e2",
    "to": "e3",
    "san": "6. e3",
    "comment": "Preparing to recapture c4."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "6... e6",
    "comment": "Solidifying the center."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "7. Bxc4",
    "comment": "White regains the pawn."
   },
   {
    "from": "f8",
    "to": "b4",
    "san": "7... Bb4",
    "comment": "Black pins the knight and enjoys a completely equal, active game."
   }
  ],
  "quizPly": 3,
  "quizPrompt": "Black to move: Counter the Queen’s Gambit with the Slav Defense, keeping your c8 bishop free!",
  "quizHint": "Support your d5 pawn with your c-pawn."
 },
 {
  "id": "london",
  "rank": 7,
  "name": "London System",
  "popularity": 3.3,
  "side": "White",
  "movesStr": "1.d4 ... 2.Bf4",
  "summary": "A low-theory, universal setup that builds a solid pyramid of pawns and pieces.",
  "coreIdea": "White builds a dark-squared pawn triangle (c3, d4, e3) with the dark-squared bishop placed outside on f4, aiming for an e5 knight outpost.",
  "traps": "If Black plays passively without challenging d4, White plays on autopilot and launches a smooth kingside attack.",
  "goldenRule": "Strike d4 immediately with an early ...c5! and attack White’s abandoned b2 square with ...Qb6 before White can consolidate.",
  "strategyIntro": "When Black plays quietly, White constructs the dream London pyramid with effortless harmony.",
  "strategyMoves": [
   {
    "from": "d2",
    "to": "d4",
    "san": "1. d4",
    "comment": "White opens."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "1... d5",
    "comment": "Black stops e4."
   },
   {
    "from": "c1",
    "to": "f4",
    "san": "2. Bf4",
    "comment": "The London hallmark—developing the bishop before e3."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Developing."
   },
   {
    "from": "e2",
    "to": "e3",
    "san": "3. e3",
    "comment": "Building the pawn pyramid."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "3... e6",
    "comment": "Passive play from Black."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "4. Nf3",
    "comment": "Controlling e5."
   },
   {
    "from": "f8",
    "to": "d6",
    "san": "4... Bd6",
    "comment": "Challenging f4."
   },
   {
    "from": "f4",
    "to": "g3",
    "san": "5. Bg3",
    "comment": "Retreating; taking on g3 opens White’s h-file."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "5... O-O",
    "comment": "Black castles."
   },
   {
    "from": "f1",
    "to": "d3",
    "san": "6. Bd3",
    "comment": "Aiming at h7."
   },
   {
    "from": "c7",
    "to": "c5",
    "san": "6... c5",
    "comment": "Black finally challenges."
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "7. c3",
    "comment": "Pyramid complete—White is rock-solid."
   }
  ],
  "counterIntro": "Punish 2.Bf4 immediately with 3...c5! and ...Qb6, targeting White’s undefended b2 pawn.",
  "counterMoves": [
   {
    "from": "d2",
    "to": "d4",
    "san": "1. d4",
    "comment": "White opens."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "1... d5",
    "comment": "Black replies."
   },
   {
    "from": "c1",
    "to": "f4",
    "san": "2. Bf4",
    "comment": "White leaves b2 undefended."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Developing."
   },
   {
    "from": "e2",
    "to": "e3",
    "san": "3. e3",
    "comment": "Preparing the pyramid."
   },
   {
    "from": "c7",
    "to": "c5",
    "san": "3... c5!",
    "comment": "Immediately attacking d4 and opening the queen’s diagonal to b6!"
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "4. c3",
    "comment": "Reinforcing d4."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "4... Nc6",
    "comment": "Developing actively."
   },
   {
    "from": "b1",
    "to": "d2",
    "san": "5. Nd2",
    "comment": "Supporting e4/f3."
   },
   {
    "from": "c8",
    "to": "f5",
    "san": "5... Bf5",
    "comment": "Active bishop development."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "6. Ngf3",
    "comment": "Developing."
   },
   {
    "from": "d8",
    "to": "b6",
    "san": "6... Qb6!",
    "comment": "Attacking b2 directly and disrupting White’s autopilot!"
   },
   {
    "from": "d1",
    "to": "b3",
    "san": "7. Qb3",
    "comment": "White defends b2."
   },
   {
    "from": "c5",
    "to": "c4",
    "san": "7... c4!",
    "comment": "Black grabs queenside space and seizes the initiative."
   }
  ],
  "quizPly": 5,
  "quizPrompt": "Black to move: White is setting up the London System. Strike the center immediately!",
  "quizHint": "Push your c-pawn two squares to challenge d4."
 },
 {
  "id": "philidor",
  "rank": 8,
  "name": "Philidor Defense",
  "popularity": 3.3,
  "side": "Black",
  "movesStr": "1.e4 e5 2.Nf3 d6",
  "summary": "Defends the center solidly while accepting a slightly cramped, counterpunching position.",
  "coreIdea": "Black defends e5 with a pawn (2...d6) to avoid tactical pins on c6, aiming to castle safely and counterpunch later with ...c6 or ...f5.",
  "traps": "Black’s dark-squared bishop is hemmed in by the d6 pawn, making Black vulnerable to central pressure if White acts fast.",
  "goldenRule": "Strike immediately with 3.d4! Open the d-file, seize a huge space advantage, and develop smoothly (Nc3, Bf4, Qd2) before Black can untangle.",
  "strategyIntro": "Black’s solid Hanham setup keeps the e5 pawn anchored and prepares to castle safely.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black matches."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "2... d6",
    "comment": "Philidor Defense—defending e5 solidly."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4",
    "comment": "White challenges the center."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "3... Nf6",
    "comment": "Counterattacking e4."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "4. Nc3",
    "comment": "Defending e4."
   },
   {
    "from": "b8",
    "to": "d7",
    "san": "4... Nbd7",
    "comment": "The Hanham setup—reinforcing e5."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "5. Bc4",
    "comment": "Active development."
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "5... Be7",
    "comment": "Preparing to castle."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "6. O-O",
    "comment": "White castles."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "6... O-O",
    "comment": "Black is cramped but completely solid."
   }
  ],
  "counterIntro": "Punish Black’s passive 2...d6 by immediately blowing open the center with 3.d4!",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "2... d6",
    "comment": "Philidor Defense."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4!",
    "comment": "Immediately attacking Black’s cramped center!"
   },
   {
    "from": "e5",
    "to": "d4",
    "san": "3... exd4",
    "comment": "Black surrenders the center."
   },
   {
    "from": "f3",
    "to": "d4",
    "san": "4. Nxd4",
    "comment": "White’s knight dominates the center."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Developing."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "5. Nc3",
    "comment": "Defending e4."
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "5... Be7",
    "comment": "Black is stuck playing passively."
   },
   {
    "from": "c1",
    "to": "f4",
    "san": "6. Bf4",
    "comment": "Controlling central squares."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "6... O-O",
    "comment": "Black castles."
   },
   {
    "from": "d1",
    "to": "d2",
    "san": "7. Qd2",
    "comment": "White can castle queenside and dominate the entire board."
   }
  ],
  "quizPly": 4,
  "quizPrompt": "White to move: Black just played the passive 2...d6. Strike the center immediately!",
  "quizHint": "Push your d-pawn two squares."
 },
 {
  "id": "ruy-lopez",
  "rank": 9,
  "name": "Ruy Lopez",
  "popularity": 2.8,
  "side": "White",
  "movesStr": "1.e4 e5 2.Nf3 Nc6 3.Bb5",
  "summary": "Applies deep, long-term positional pressure on the knight defending Black’s center.",
  "coreIdea": "Known as \"Spanish Torture,\" White pressures c6, castles early, plays Re1 and c3, and prepares a devastating d4 central breakthrough.",
  "traps": "White’s light-squared bishop on b3 slices straight toward f7 while White’s knights maneuver via Nbd2-f1-g3 to attack Black’s king.",
  "goldenRule": "Play the Berlin Defense (3...Nf6!). Counterattack e4 immediately, trade queens early on d8, and neutralize White’s kingside attack.",
  "strategyIntro": "White executes the classic Ruy Lopez build-up: O-O, Re1, c3, and h3 before launching d4.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Defending e5."
   },
   {
    "from": "f1",
    "to": "b5",
    "san": "3. Bb5",
    "comment": "Ruy Lopez—pressuring the defender of e5."
   },
   {
    "from": "a7",
    "to": "a6",
    "san": "3... a6",
    "comment": "Morphy Defense—putting the question to the bishop."
   },
   {
    "from": "b5",
    "to": "a4",
    "san": "4. Ba4",
    "comment": "Maintaining the pin."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Attacking e4."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "5. O-O",
    "comment": "White castles safely."
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "5... Be7",
    "comment": "Preparing to castle."
   },
   {
    "from": "f1",
    "to": "e1",
    "san": "6. Re1",
    "comment": "Defending e4 and threatening Bxc6."
   },
   {
    "from": "b7",
    "to": "b5",
    "san": "6... b5",
    "comment": "Chasing the bishop."
   },
   {
    "from": "a4",
    "to": "b3",
    "san": "7. Bb3",
    "comment": "Aiming at f7."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "7... d6",
    "comment": "Solidifying e5."
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "8. c3",
    "comment": "Preparing d4."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "8... O-O",
    "comment": "Black castles."
   },
   {
    "from": "h2",
    "to": "h3",
    "san": "9. h3",
    "comment": "Preventing ...Bg4—classic Spanish Torture setup."
   }
  ],
  "counterIntro": "The Berlin Defense (3...Nf6!) trades queens early and completely shuts down White’s kingside attack.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Defending e5."
   },
   {
    "from": "f1",
    "to": "b5",
    "san": "3. Bb5",
    "comment": "Ruy Lopez."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "3... Nf6!",
    "comment": "The Berlin Defense! Counterattacking e4 immediately."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "4. O-O",
    "comment": "White castles."
   },
   {
    "from": "f6",
    "to": "e4",
    "san": "4... Nxe4",
    "comment": "Black grabs the e4 pawn."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "5. d4",
    "comment": "Opening the center."
   },
   {
    "from": "e4",
    "to": "d6",
    "san": "5... Nd6",
    "comment": "Attacking the b5 bishop."
   },
   {
    "from": "b5",
    "to": "c6",
    "san": "6. Bxc6",
    "comment": "White trades."
   },
   {
    "from": "d7",
    "to": "c6",
    "san": "6... dxc6",
    "comment": "Opening the d-file."
   },
   {
    "from": "d4",
    "to": "e5",
    "san": "7. dxe5",
    "comment": "White attacks the knight."
   },
   {
    "from": "d6",
    "to": "f5",
    "san": "7... Nf5",
    "comment": "Active square."
   },
   {
    "from": "d1",
    "to": "d8",
    "san": "8. Qxd8+",
    "comment": "Queens come off!"
   },
   {
    "from": "e8",
    "to": "d8",
    "san": "8... Kxd8",
    "comment": "The Berlin Endgame—Black has the bishop pair and zero attack to worry about."
   }
  ],
  "quizPly": 5,
  "quizPrompt": "Black to move: Meet the Ruy Lopez (3.Bb5) with the rock-solid Berlin Defense!",
  "quizHint": "Develop your g8 knight to counterattack White’s e4 pawn."
 },
 {
  "id": "english",
  "rank": 10,
  "name": "English Opening",
  "popularity": 2.5,
  "side": "White",
  "movesStr": "1.c4",
  "summary": "A flexible flank opening that controls the d5 square from the side.",
  "coreIdea": "White plays a Reversed Sicilian with an extra tempo, pairing c4, Nc3, and a fianchettoed Bg2 to slice across the h1-a8 diagonal.",
  "traps": "If Black plays passively, White’s g2 bishop becomes a monster beaming straight down the long diagonal.",
  "goldenRule": "Claim central space immediately with 1...e5 and strike with an early ...d5! to activate your pieces before White consolidates.",
  "strategyIntro": "White sets up the classic Reversed Sicilian with a lethal fianchettoed bishop on g2.",
  "strategyMoves": [
   {
    "from": "c2",
    "to": "c4",
    "san": "1. c4",
    "comment": "English Opening—controlling d5 from the flank."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black claims central space."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "2. Nc3",
    "comment": "Increasing control over d5."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Developing."
   },
   {
    "from": "g2",
    "to": "g3",
    "san": "3. g3",
    "comment": "Preparing the g2 fianchetto."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "3... d5",
    "comment": "Black strikes."
   },
   {
    "from": "c4",
    "to": "d5",
    "san": "4. cxd5",
    "comment": "White trades flank pawn for central pawn."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "4... Nxd5",
    "comment": "Recapture."
   },
   {
    "from": "f1",
    "to": "g2",
    "san": "5. Bg2",
    "comment": "The monster bishop hits d5."
   },
   {
    "from": "d5",
    "to": "b6",
    "san": "5... Nb6",
    "comment": "Black retreats."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "6. Nf3",
    "comment": "Developing."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "6... Nc6",
    "comment": "Defending e5."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "7. O-O",
    "comment": "White has a super-active Reversed Sicilian."
   }
  ],
  "counterIntro": "Black develops both knights rapidly and hits the center with ...d5! to claim active piece play.",
  "counterMoves": [
   {
    "from": "c2",
    "to": "c4",
    "san": "1. c4",
    "comment": "English Opening."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Seizing central space."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "2. Nc3",
    "comment": "Developing."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Developing."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "3. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "3... Nc6",
    "comment": "Defending e5."
   },
   {
    "from": "g2",
    "to": "g3",
    "san": "4. g3",
    "comment": "Preparing Bg2."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "4... d5!",
    "comment": "The key central counter-strike! Opening lines for Black’s pieces."
   },
   {
    "from": "c4",
    "to": "d5",
    "san": "5. cxd5",
    "comment": "White captures."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "5... Nxd5",
    "comment": "Centralized knight."
   },
   {
    "from": "f1",
    "to": "g2",
    "san": "6. Bg2",
    "comment": "Fianchetto."
   },
   {
    "from": "c8",
    "to": "e6",
    "san": "6... Be6",
    "comment": "Developing actively and supporting d5."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "7. O-O",
    "comment": "White castles."
   },
   {
    "from": "d5",
    "to": "b6",
    "san": "7... Nb6",
    "comment": "Black has smooth development and full central equality."
   }
  ],
  "quizPly": 7,
  "quizPrompt": "Black to move: Don’t let White dominate the long diagonal—strike the center immediately!",
  "quizHint": "Push your d-pawn two squares to d5."
 },
 {
  "id": "scotch",
  "rank": 11,
  "name": "Scotch Game",
  "popularity": 2.4,
  "side": "White",
  "movesStr": "1.e4 e5 2.Nf3 Nc6 3.d4",
  "summary": "Blows open the center early to trade pawns for open lines and active pieces.",
  "coreIdea": "White skips the slow Ruy Lopez buildup and immediately trades on d4, gaining open diagonals, space, and fast piece activity.",
  "traps": "If Black plays 4...Bc5, White’s Be3 and Bc4 create immediate tactical pressure in the center.",
  "goldenRule": "Play the Schmidt Variation (4...Nf6!). Counterattack e4 immediately, then pin White’s overextended e5 pawn with ...Qe7 and ...Ba6.",
  "strategyIntro": "White opens the center on move 3 and rapidly mobilizes all minor pieces.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Defending e5."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4",
    "comment": "Scotch Game—blowing open the center early."
   },
   {
    "from": "e5",
    "to": "d4",
    "san": "3... exd4",
    "comment": "Black captures."
   },
   {
    "from": "f3",
    "to": "d4",
    "san": "4. Nxd4",
    "comment": "White centralizes."
   },
   {
    "from": "f8",
    "to": "c5",
    "san": "4... Bc5",
    "comment": "Classical reply."
   },
   {
    "from": "c1",
    "to": "e3",
    "san": "5. Be3",
    "comment": "Defending d4 and eyeing c5."
   },
   {
    "from": "d8",
    "to": "f6",
    "san": "5... Qf6",
    "comment": "Pressuring d4."
   },
   {
    "from": "c2",
    "to": "c3",
    "san": "6. c3",
    "comment": "Reinforcing d4."
   },
   {
    "from": "g8",
    "to": "e7",
    "san": "6... Nge7",
    "comment": "Developing."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "7. Bc4",
    "comment": "White has rapid development and strong central control."
   }
  ],
  "counterIntro": "The Schmidt Counterattack (4...Nf6!) immediately pressures e4 and punishes White’s advanced center.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Developing."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Defending."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4",
    "comment": "Scotch Game."
   },
   {
    "from": "e5",
    "to": "d4",
    "san": "3... exd4",
    "comment": "Capture."
   },
   {
    "from": "f3",
    "to": "d4",
    "san": "4. Nxd4",
    "comment": "Recapture."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6!",
    "comment": "Schmidt Counterattack! Immediately attacking e4."
   },
   {
    "from": "d4",
    "to": "c6",
    "san": "5. Nxc6",
    "comment": "White trades."
   },
   {
    "from": "b7",
    "to": "c6",
    "san": "5... bxc6",
    "comment": "Recapturing toward the center."
   },
   {
    "from": "e4",
    "to": "e5",
    "san": "6. e5",
    "comment": "White pushes forward."
   },
   {
    "from": "d8",
    "to": "e7",
    "san": "6... Qe7",
    "comment": "Pinning the e5 pawn!"
   },
   {
    "from": "d1",
    "to": "e2",
    "san": "7. Qe2",
    "comment": "Defending e5."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "7... Nd5",
    "comment": "Centralizing."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "8. c4",
    "comment": "Kicking the knight."
   },
   {
    "from": "c8",
    "to": "a6",
    "san": "8... Ba6!",
    "comment": "Pinning the c4 pawn and generating fierce counterplay!"
   }
  ],
  "quizPly": 7,
  "quizPrompt": "Black to move: White just recaptured 4.Nxd4. Launch the Schmidt Counterattack against e4!",
  "quizHint": "Develop your g8 knight to f6."
 },
 {
  "id": "petrov",
  "rank": 12,
  "name": "Petrov Defense",
  "popularity": 2.1,
  "side": "Black",
  "movesStr": "1.e4 e5 2.Nf3 Nf6",
  "summary": "Mirrors White’s knight move to immediately counterattack the e4 pawn and neutralize threats.",
  "coreIdea": "Black avoids the Ruy Lopez and Italian Game entirely by counterattacking e4 on move 2, steering into symmetrical, rock-solid positions.",
  "traps": "Beginner trap: After 3.Nxe5, Black must play 3...d6 first—never 3...Nxe4?, which loses to 4.Qe2!",
  "goldenRule": "Break the symmetry with the Nimzowitsch Attack (5.Nc3!). Trade knights, castle queenside (Qd2, O-O-O), and launch a kingside pawn storm.",
  "strategyIntro": "Black neutralizes White’s opening advantage with symmetrical solidity and zero weaknesses.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Attacking e5."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Petrov Defense—counterattacking e4."
   },
   {
    "from": "f3",
    "to": "e5",
    "san": "3. Nxe5",
    "comment": "White takes."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "3... d6!",
    "comment": "Crucial—kicking the knight before taking e4."
   },
   {
    "from": "e5",
    "to": "f3",
    "san": "4. Nf3",
    "comment": "Retreat."
   },
   {
    "from": "f6",
    "to": "e4",
    "san": "4... Nxe4",
    "comment": "Black regains the pawn."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "5. d4",
    "comment": "Claiming space."
   },
   {
    "from": "d6",
    "to": "d5",
    "san": "5... d5",
    "comment": "Anchoring the e4 knight."
   },
   {
    "from": "f1",
    "to": "d3",
    "san": "6. Bd3",
    "comment": "Developing."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "6... Nc6",
    "comment": "Developing."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "7. O-O",
    "comment": "White castles."
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "7... Be7",
    "comment": "Rock-solid equality for Black."
   }
  ],
  "counterIntro": "The Nimzowitsch Attack (5.Nc3!) shatters the boring symmetry and prepares a fierce opposite-side castling attack.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "2. Nf3",
    "comment": "Developing."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Petrov Defense."
   },
   {
    "from": "f3",
    "to": "e5",
    "san": "3. Nxe5",
    "comment": "White captures."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "3... d6",
    "comment": "Kicking the knight."
   },
   {
    "from": "e5",
    "to": "f3",
    "san": "4. Nf3",
    "comment": "Retreat."
   },
   {
    "from": "f6",
    "to": "e4",
    "san": "4... Nxe4",
    "comment": "Black recaptures."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "5. Nc3!",
    "comment": "Nimzowitsch Attack! Immediately challenging the e4 knight to unbalance the game."
   },
   {
    "from": "e4",
    "to": "c3",
    "san": "5... Nxc3",
    "comment": "Black trades."
   },
   {
    "from": "d2",
    "to": "c3",
    "san": "6. dxc3",
    "comment": "Opening diagonals for both bishops and the queen!"
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "6... Be7",
    "comment": "Black prepares to castle."
   },
   {
    "from": "c1",
    "to": "e3",
    "san": "7. Be3",
    "comment": "Clearing the back rank."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "7... O-O",
    "comment": "Black castles kingside."
   },
   {
    "from": "d1",
    "to": "d2",
    "san": "8. Qd2",
    "comment": "White castles queenside next and launches a direct kingside attack!"
   }
  ],
  "quizPly": 8,
  "quizPrompt": "White to move: Break the Petrov symmetry and prepare a sharp queenside castling attack!",
  "quizHint": "Develop your b1 knight to challenge Black’s knight on e4."
 },
 {
  "id": "vienna",
  "rank": 13,
  "name": "Vienna Game",
  "popularity": 2,
  "side": "White",
  "movesStr": "1.e4 e5 2.Nc3",
  "summary": "Develops the queenside knight first to prepare an aggressive f4 kingside push.",
  "coreIdea": "By delaying Nf3, White keeps the f-pawn free to push f4, playing a stronger, safer version of the King’s Gambit.",
  "traps": "If Black plays 2...Nf6 3.f4 exf4?, White plays 4.e5! and traps or kicks Black’s knight back to g8.",
  "goldenRule": "Never take on f4! Meet 3.f4 with the immediate central counter-strike 3...d5! to shatter White’s center.",
  "strategyIntro": "White uses 2.Nc3 and 3.f4 to create sharp central tension and kingside initiative.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "2. Nc3",
    "comment": "Vienna Game—defending e4 and keeping f4 open."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Developing."
   },
   {
    "from": "f2",
    "to": "f4",
    "san": "3. f4",
    "comment": "Vienna Gambit—challenging e5."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "3... d5",
    "comment": "Black strikes the center."
   },
   {
    "from": "f4",
    "to": "e5",
    "san": "4. fxe5",
    "comment": "White attacks the knight."
   },
   {
    "from": "f6",
    "to": "e4",
    "san": "4... Nxe4",
    "comment": "Knight leaps in."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Developing."
   },
   {
    "from": "c8",
    "to": "g4",
    "san": "5... Bg4",
    "comment": "Pinning the knight."
   },
   {
    "from": "d1",
    "to": "e2",
    "san": "6. Qe2",
    "comment": "Pressuring e4 and preparing sharp play."
   }
  ],
  "counterIntro": "Black’s central counter-strike 3...d5! immediately punishes White’s delayed Nf3 and shatters the center.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "2. Nc3",
    "comment": "Vienna Game."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "2... Nf6",
    "comment": "Developing."
   },
   {
    "from": "f2",
    "to": "f4",
    "san": "3. f4",
    "comment": "White goes for the Vienna Gambit."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "3... d5!",
    "comment": "The golden counter-strike! Never play 3...exf4?."
   },
   {
    "from": "f4",
    "to": "e5",
    "san": "4. fxe5",
    "comment": "White captures."
   },
   {
    "from": "f6",
    "to": "e4",
    "san": "4... Nxe4",
    "comment": "Active knight jump."
   },
   {
    "from": "d2",
    "to": "d3",
    "san": "5. d3",
    "comment": "White kicks the knight."
   },
   {
    "from": "e4",
    "to": "c3",
    "san": "5... Nxc3",
    "comment": "Black doubles White’s pawns."
   },
   {
    "from": "b2",
    "to": "c3",
    "san": "6. bxc3",
    "comment": "Recapture."
   },
   {
    "from": "d5",
    "to": "d4",
    "san": "6... d4!",
    "comment": "Shattering White’s queenside structure with a great position for Black."
   }
  ],
  "quizPly": 5,
  "quizPrompt": "Black to move: White just played 3.f4 (Vienna Gambit). Do NOT take on f4—find the central counter-strike!",
  "quizHint": "Push your d-pawn two squares to d5."
 },
 {
  "id": "kings-gambit",
  "rank": 14,
  "name": "King's Gambit",
  "popularity": 1.8,
  "side": "White",
  "movesStr": "1.e4 e5 2.f4",
  "summary": "Sacrifices the f-pawn to deflect Black’s center and launch a rapid kingside attack.",
  "coreIdea": "White offers the f4 pawn to open the f-file for the rook, build a massive center, and overwhelm f7.",
  "traps": "If Black clings greedily to the f4 pawn without developing, White’s open f-file and Bc4 create unstoppable mating attacks.",
  "goldenRule": "Counterattack in the center immediately with 2...d5! (Falkbeer / Modern Refutation), exposing White’s weakened e1-h4 diagonal.",
  "strategyIntro": "White opens the f-file and rapidly mobilizes pieces toward f7.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "f2",
    "to": "f4",
    "san": "2. f4",
    "comment": "King’s Gambit—sacrificing the f-pawn for an open f-file."
   },
   {
    "from": "e5",
    "to": "f4",
    "san": "2... exf4",
    "comment": "Black accepts."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "3. Nf3",
    "comment": "Stopping Qh4+ and developing."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "3... d5",
    "comment": "Black counters in the center."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "4. exd5",
    "comment": "Capture."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Developing."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "5. Bc4",
    "comment": "Aiming at f7."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "5... Nxd5",
    "comment": "Recapture."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "6. O-O",
    "comment": "White’s rook hits the open f-file immediately."
   }
  ],
  "counterIntro": "Strike back immediately with 2...d5! to seize rapid development and expose White’s weakened kingside.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "f2",
    "to": "f4",
    "san": "2. f4",
    "comment": "King’s Gambit."
   },
   {
    "from": "d7",
    "to": "d5",
    "san": "2... d5!",
    "comment": "Falkbeer / Modern Counter! Fighting fire with fire in the center."
   },
   {
    "from": "e4",
    "to": "d5",
    "san": "3. exd5",
    "comment": "White captures."
   },
   {
    "from": "e5",
    "to": "f4",
    "san": "3... exf4",
    "comment": "Black opens lines."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "4. Nf3",
    "comment": "Preventing Qh4+."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6",
    "comment": "Developing rapidly."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "5. Bc4",
    "comment": "White develops."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "5... Nxd5",
    "comment": "Centralizing."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "6. O-O",
    "comment": "White castles."
   },
   {
    "from": "c8",
    "to": "e6",
    "san": "6... Be6",
    "comment": "Black develops smoothly with a rock-solid, active position."
   }
  ],
  "quizPly": 3,
  "quizPrompt": "Black to move: White just played 2.f4 (King’s Gambit). Strike back in the center immediately!",
  "quizHint": "Push your d-pawn two squares to d5."
 },
 {
  "id": "modern",
  "rank": 15,
  "name": "Modern Defense",
  "popularity": 1.8,
  "side": "Black",
  "movesStr": "1.e4 g6",
  "summary": "A hypermodern strategy that fianchettoes the dark-squared bishop to undermine White’s center.",
  "coreIdea": "Black lets White occupy the center with pawns, then uses the g7 bishop and flexible pawn breaks (...c6, ...d6, ...b5) to snipe at White’s center.",
  "traps": "If White overextends carelessly, Black’s g7 bishop slices straight through White’s queenside.",
  "goldenRule": "Build the 150 Attack / Classical Clamp (Be3, Qd2, f3) and launch a direct h4-h5 pawn storm right into Black’s fianchetto!",
  "strategyIntro": "Black waits flexibly behind the g7 bishop, ready to undermine White’s center.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "g7",
    "to": "g6",
    "san": "1... g6",
    "comment": "Modern Defense—preparing the dark-squared fianchetto."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "2. d4",
    "comment": "White takes the full center."
   },
   {
    "from": "f8",
    "to": "g7",
    "san": "2... Bg7",
    "comment": "The hypermodern sniper takes aim at d4."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Developing."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "3... d6",
    "comment": "Controlling e5."
   },
   {
    "from": "f2",
    "to": "f4",
    "san": "4. f4",
    "comment": "White expands aggressively."
   },
   {
    "from": "c7",
    "to": "c6",
    "san": "4... c6",
    "comment": "Flexible waiting move."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Developing."
   },
   {
    "from": "c8",
    "to": "g4",
    "san": "5... Bg4",
    "comment": "Pinning the f3 defender of d4."
   }
  ],
  "counterIntro": "Build an unshakable center (Be3, Qd2, f3) and rip open Black’s kingside with 7.h4!",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "g7",
    "to": "g6",
    "san": "1... g6",
    "comment": "Modern Defense."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "2. d4",
    "comment": "Full center."
   },
   {
    "from": "f8",
    "to": "g7",
    "san": "2... Bg7",
    "comment": "Fianchetto."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Developing."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "3... d6",
    "comment": "Solid."
   },
   {
    "from": "c1",
    "to": "e3",
    "san": "4. Be3",
    "comment": "Reinforcing d4 and preparing Qd2."
   },
   {
    "from": "a7",
    "to": "a6",
    "san": "4... a6",
    "comment": "Black prepares queenside expansion."
   },
   {
    "from": "d1",
    "to": "d2",
    "san": "5. Qd2",
    "comment": "Lining up Bh6 to trade off Black’s prized g7 bishop."
   },
   {
    "from": "b7",
    "to": "b5",
    "san": "5... b5",
    "comment": "Queenside push."
   },
   {
    "from": "f2",
    "to": "f3",
    "san": "6. f3",
    "comment": "Rock-solid center, blunting ...Ng4."
   },
   {
    "from": "b8",
    "to": "d7",
    "san": "6... Nd7",
    "comment": "Developing."
   },
   {
    "from": "h2",
    "to": "h4",
    "san": "7. h4!",
    "comment": "Direct kingside assault! Threatening h5 to rip open the h-file."
   }
  ],
  "quizPly": 12,
  "quizPrompt": "White to move: Your center is rock-solid (Be3, Qd2, f3). Launch the direct kingside pawn storm against Black’s fianchetto!",
  "quizHint": "Push your h-pawn two squares to h4."
 },
 {
  "id": "kings-indian",
  "rank": 16,
  "name": "King's Indian Defense",
  "popularity": 1.5,
  "side": "Black",
  "movesStr": "1.d4 Nf6 2.c4 g6",
  "summary": "Lets White build a broad center before exploding with ...e5 and a fierce kingside attack.",
  "coreIdea": "Black castles early behind the g7 bishop, strikes with ...e5, and launches a blistering ...f5-f4 kingside pawn storm.",
  "traps": "If White plays carelessly on the kingside, Black’s ...f5, ...f4, and ...g5 can deliver checkmate before White reacts.",
  "goldenRule": "Play the Saemisch Setup (5.f3, 6.Be3) and lock the center with 7.d5! Once closed, roll over Black on the queenside.",
  "strategyIntro": "Black coils up behind the g7 bishop and strikes the center with ...e5, preparing a kingside storm.",
  "strategyMoves": [
   {
    "from": "d2",
    "to": "d4",
    "san": "1. d4",
    "comment": "White opens."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "1... Nf6",
    "comment": "Flexible development."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "2. c4",
    "comment": "White expands."
   },
   {
    "from": "g7",
    "to": "g6",
    "san": "2... g6",
    "comment": "King’s Indian fianchetto."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Preparing e4."
   },
   {
    "from": "f8",
    "to": "g7",
    "san": "3... Bg7",
    "comment": "The KID bishop."
   },
   {
    "from": "e2",
    "to": "e4",
    "san": "4. e4",
    "comment": "Broad center."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "4... d6",
    "comment": "Preparing ...e5."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "5. Nf3",
    "comment": "Developing."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "5... O-O",
    "comment": "Black castles."
   },
   {
    "from": "f1",
    "to": "e2",
    "san": "6. Be2",
    "comment": "Classical."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "6... e5",
    "comment": "Striking the center."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "7. O-O",
    "comment": "White castles."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "7... Nc6",
    "comment": "Pressuring d4 and preparing ...f5."
   }
  ],
  "counterIntro": "The Saemisch Clamp (5.f3, 6.Be3, 7.d5!) locks the center and shuts down Black’s counterplay.",
  "counterMoves": [
   {
    "from": "d2",
    "to": "d4",
    "san": "1. d4",
    "comment": "White opens."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "1... Nf6",
    "comment": "Developing."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "2. c4",
    "comment": "Expanding."
   },
   {
    "from": "g7",
    "to": "g6",
    "san": "2... g6",
    "comment": "KID."
   },
   {
    "from": "b1",
    "to": "c3",
    "san": "3. Nc3",
    "comment": "Developing."
   },
   {
    "from": "f8",
    "to": "g7",
    "san": "3... Bg7",
    "comment": "Fianchetto."
   },
   {
    "from": "e2",
    "to": "e4",
    "san": "4. e4",
    "comment": "Full center."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "4... d6",
    "comment": "Solid."
   },
   {
    "from": "f2",
    "to": "f3",
    "san": "5. f3",
    "comment": "The Saemisch! Rock-solid support for e4."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "5... O-O",
    "comment": "Black castles."
   },
   {
    "from": "c1",
    "to": "e3",
    "san": "6. Be3",
    "comment": "Developing."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "6... e5",
    "comment": "Black strikes."
   },
   {
    "from": "d4",
    "to": "d5",
    "san": "7. d5!",
    "comment": "Locking the center! White now dominates space and rolls on the queenside."
   }
  ],
  "quizPly": 12,
  "quizPrompt": "White to move: Black just struck with 6...e5. Lock the center to claim a massive space advantage!",
  "quizHint": "Push your d4 pawn forward to d5."
 },
 {
  "id": "alekhine",
  "rank": 17,
  "name": "Alekhine's Defense",
  "popularity": 1.1,
  "side": "Black",
  "movesStr": "1.e4 Nf6",
  "summary": "Provokes White’s pawns forward to attack and undermine them as overextended targets.",
  "coreIdea": "Black invites White to chase the knight across the board with e5, c4, and f4, hoping White’s massive pawn center becomes weak and collapses.",
  "traps": "If White blindly pushes every pawn (Four Pawns Attack) without developing pieces, Black shreds the center with ...d6 and ...Nc6.",
  "goldenRule": "Don’t take the bait! Play the Modern Restraint Variation (4.Nf3!)—keep a clean space advantage, develop smoothly, and castle safely.",
  "strategyIntro": "Black provokes White’s pawns forward and immediately swarms the overextended center.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "1... Nf6",
    "comment": "Alekhine’s Defense—provoking e5."
   },
   {
    "from": "e4",
    "to": "e5",
    "san": "2. e5",
    "comment": "White chases the knight."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "2... Nd5",
    "comment": "Central jump."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4",
    "comment": "Claiming space."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "3... d6",
    "comment": "Undermining e5."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "4. c4",
    "comment": "Chasing again."
   },
   {
    "from": "d5",
    "to": "b6",
    "san": "4... Nb6",
    "comment": "Retreat."
   },
   {
    "from": "f2",
    "to": "f4",
    "san": "5. f4",
    "comment": "Four Pawns Attack—huge but risky."
   },
   {
    "from": "d6",
    "to": "e5",
    "san": "5... dxe5",
    "comment": "Black chips away."
   },
   {
    "from": "f4",
    "to": "e5",
    "san": "6. fxe5",
    "comment": "Recapture."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "6... Nc6",
    "comment": "Swarming White’s overextended d4 pawn."
   }
  ],
  "counterIntro": "The Modern Restraint Variation (4.Nf3!) refuses to overextend, keeping a rock-solid space advantage.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "1... Nf6",
    "comment": "Alekhine’s Defense."
   },
   {
    "from": "e4",
    "to": "e5",
    "san": "2. e5",
    "comment": "Gaining space."
   },
   {
    "from": "f6",
    "to": "d5",
    "san": "2... Nd5",
    "comment": "Knight jumps."
   },
   {
    "from": "d2",
    "to": "d4",
    "san": "3. d4",
    "comment": "Solid center."
   },
   {
    "from": "d7",
    "to": "d6",
    "san": "3... d6",
    "comment": "Challenging e5."
   },
   {
    "from": "g1",
    "to": "f3",
    "san": "4. Nf3!",
    "comment": "Modern Restraint! Developing smoothly instead of overextending with f4."
   },
   {
    "from": "c8",
    "to": "g4",
    "san": "4... Bg4",
    "comment": "Pinning the knight."
   },
   {
    "from": "f1",
    "to": "e2",
    "san": "5. Be2",
    "comment": "Calmly breaking the pin."
   },
   {
    "from": "e7",
    "to": "e6",
    "san": "5... e6",
    "comment": "Black prepares to develop."
   },
   {
    "from": "e1",
    "to": "g1",
    "san": "6. O-O",
    "comment": "King safety first."
   },
   {
    "from": "f8",
    "to": "e7",
    "san": "6... Be7",
    "comment": "Developing."
   },
   {
    "from": "c2",
    "to": "c4",
    "san": "7. c4",
    "comment": "Now kicking the knight with full support!"
   },
   {
    "from": "d5",
    "to": "b6",
    "san": "7... Nb6",
    "comment": "Retreat."
   },
   {
    "from": "e5",
    "to": "d6",
    "san": "8. exd6",
    "comment": "Simplifying cleanly."
   },
   {
    "from": "c7",
    "to": "d6",
    "san": "8... cxd6",
    "comment": "White enjoys a safe, lasting space advantage."
   }
  ],
  "quizPly": 6,
  "quizPrompt": "White to move: Refuse to overextend against Alekhine’s Defense—play the Modern Restraint move!",
  "quizHint": "Develop your g1 knight to f3."
 },
 {
  "id": "scholars-trap",
  "rank": 18,
  "name": "Fried Liver / Scholar's Mate Traps",
  "popularity": 0.9,
  "side": "White",
  "movesStr": "Early f7 Assault",
  "summary": "Ultra-direct beginner traps targeting the vulnerable f7 square right out of the opening.",
  "coreIdea": "White brings the queen out early to h5 alongside Bc4, aiming to deliver a 4-move checkmate on f7 before Black notices.",
  "traps": "Never play 2...g6? before defending e5, or 3.Qxe5+ forks your king and h8 rook! And never play 3...Nf6?? when f7 is undefended.",
  "goldenRule": "Defend e5 first (2...Nc6), then block mate and kick the queen with 3...g6! Once Qf3 appears, calmly play 4...Nf6 and enjoy a huge lead in development.",
  "strategyIntro": "Watch how Scholar’s Mate punishes 3...Nf6?? with an instant checkmate on f7.",
  "strategyMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "Opens lines for the queen and bishop."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "d1",
    "to": "h5",
    "san": "2. Qh5",
    "comment": "Wayward Queen—attacking e5 and eyeing f7."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6",
    "comment": "Black sensibly defends e5 first."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "3. Bc4",
    "comment": "Threatening Qxf7# checkmate!"
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "3... Nf6??",
    "comment": "Blunder! Black forgets f7 is undefended."
   },
   {
    "from": "h5",
    "to": "f7",
    "san": "4. Qxf7#",
    "comment": "Checkmate in 4 moves!"
   }
  ],
  "counterIntro": "The exact refutation: defend e5 with 2...Nc6, kick the queen with 3...g6!, and block the f-file with 4...Nf6.",
  "counterMoves": [
   {
    "from": "e2",
    "to": "e4",
    "san": "1. e4",
    "comment": "White opens."
   },
   {
    "from": "e7",
    "to": "e5",
    "san": "1... e5",
    "comment": "Black replies."
   },
   {
    "from": "d1",
    "to": "h5",
    "san": "2. Qh5",
    "comment": "White attacks e5."
   },
   {
    "from": "b8",
    "to": "c6",
    "san": "2... Nc6!",
    "comment": "Defends e5 first so Qxe5+ is impossible."
   },
   {
    "from": "f1",
    "to": "c4",
    "san": "3. Bc4",
    "comment": "Threatening Qxf7#."
   },
   {
    "from": "g7",
    "to": "g6",
    "san": "3... g6!",
    "comment": "Blocks mate and kicks the White queen with tempo!"
   },
   {
    "from": "h5",
    "to": "f3",
    "san": "4. Qf3",
    "comment": "White renews the Qxf7# threat."
   },
   {
    "from": "g8",
    "to": "f6",
    "san": "4... Nf6!",
    "comment": "Cleanly blocks the f-file and develops."
   },
   {
    "from": "g1",
    "to": "e2",
    "san": "5. Ne2",
    "comment": "White develops."
   },
   {
    "from": "f8",
    "to": "g7",
    "san": "5... Bg7",
    "comment": "Fianchettoing the bishop."
   },
   {
    "from": "d2",
    "to": "d3",
    "san": "6. d3",
    "comment": "Opening the c1 bishop."
   },
   {
    "from": "e8",
    "to": "g8",
    "san": "6... O-O",
    "comment": "Black is completely safe and ahead in development!"
   }
  ],
  "quizPly": 5,
  "quizPrompt": "Black to move: White just played 3.Bc4 threatening Qxf7#. Stop mate and kick the queen!",
  "quizHint": "Push your g-pawn one square to g6."
 }
];
