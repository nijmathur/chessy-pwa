/**
 * Model games — famous miniatures to step through with comments.
 * Every SAN move is validated by the test suite against chess.js.
 */

export interface ModelGameMove { san: string; comment?: string; }

export interface ModelGame {
  id: string;
  title: string;
  players: string;
  year: string;
  intro: string;
  moves: ModelGameMove[];
}

export const MODEL_GAMES: ModelGame[] = [
  {
    id: 'opera-game',
    title: 'The Opera Game',
    players: 'Paul Morphy vs Duke Karl & Count Isouard, Paris',
    year: '1858',
    intro: 'The most famous development lesson ever played: every piece comes out with a purpose, and the king is mated before it gets to castle.',
    moves: [
      { san: 'e4', comment: 'Take the centre.' },
      { san: 'e5' },
      { san: 'Nf3', comment: 'Develops with a threat against e5.' },
      { san: 'd6' },
      { san: 'd4', comment: 'Open the centre while the opponent is undeveloped.' },
      { san: 'Bg4', comment: 'Pins the knight — but a pin without a break is a target.' },
      { san: 'dxe5', comment: 'Force the trade: black must recapture with the doomed bishop.' },
      { san: 'Bxf3' },
      { san: 'Qxf3' },
      { san: 'dxe5' },
      { san: 'Bc4', comment: 'Aims straight at the weak f7 square.' },
      { san: 'Nf6' },
      { san: 'Qb3', comment: 'Double attack: b7 and the f7 square. Black must defend.' },
      { san: 'Qe7' },
      { san: 'Nc3', comment: 'Develop a piece with tempo — every move attacks.' },
      { san: 'c6' },
      { san: 'Bg5', comment: 'Pin the knight and apply more pressure on f7.' },
      { san: 'b5', comment: 'Tries to push the bishop off the diagonal — but the pawn is now a target.' },
      { san: 'Nxb5!', comment: 'The sacrifice: open the b-file and the a2-g8 diagonal at once.' },
      { san: 'cxb5' },
      { san: 'Bxb5+', comment: 'Check — every piece joins the attack.' },
      { san: 'Nbd7' },
      { san: 'O-O-O', comment: 'All in: the rook arrives on the d-file with tempo.' },
      { san: 'Rd8' },
      { san: 'Rxd7', comment: 'Remove the defender of the d-file.' },
      { san: 'Rxd7' },
      { san: 'Rd1', comment: 'The rook returns with a pin on the d-file.' },
      { san: 'Qe6' },
      { san: 'Bxd7+', comment: 'Check again: the king is dragged forward.' },
      { san: 'Nxd7' },
      { san: 'Qb8+!', comment: 'The classic queen sacrifice — the knight cannot refuse.' },
      { san: 'Nxb8' },
      { san: 'Rd8#', comment: 'Mate with two pieces doing all the work. Not a queen in sight.' },
    ],
  },
  {
    id: 'legalls-mate',
    title: "Legal's Mate",
    players: 'Legall de Kermeur vs Saint Brie, Paris',
    year: '1750',
    intro: 'A miniature about traps in the opening: the bishop and knights mate a king that walked out its own front door.',
    moves: [
      { san: 'e4', comment: 'Centre first.' },
      { san: 'e5' },
      { san: 'Nf3', comment: 'Attack e5.' },
      { san: 'd6' },
      { san: 'Bc4', comment: 'Eye f7 again.' },
      { san: 'Bg4', comment: 'Pins the knight — walk into the trap.' },
      { san: 'Nc3', comment: 'Pretend not to notice the queen being attacked!' },
      { san: 'g6', comment: 'Black grabs the bait without a thought.' },
      { san: 'Nxe5!!', comment: 'The whole point — the queen is bait.' },
      { san: 'Bxd1', comment: 'Takes the queen…' },
      { san: 'Bxf7+', comment: '…and the king has nowhere good to go.' },
      { san: 'Ke7' },
      { san: 'Nd5#', comment: 'Double check from the two knights: mate with only three pieces. Never grab a queen in the opening.' },
    ],
  },
];
