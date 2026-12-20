import type { AnnotatedGame, BiText, MicroLesson, PlayableEndgame } from '../core/types'

export interface CurriculumTier {
  tier: 1 | 2 | 3 | 4 | 5
  titleKey: 'tier1Title' | 'tier2Title' | 'tier3Title' | 'tier4Title' | 'tier5Title'
  descKey: 'tier1Desc' | 'tier2Desc' | 'tier3Desc' | 'tier4Desc' | 'tier5Desc'
  badge: BiText
}

export const CURRICULUM_TIERS: CurriculumTier[] = [
  { tier: 1, titleKey: 'tier1Title', descKey: 'tier1Desc', badge: { en: 'Beginner', id: 'Pemula' } },
  { tier: 2, titleKey: 'tier2Title', descKey: 'tier2Desc', badge: { en: 'Tactics', id: 'Taktik' } },
  { tier: 3, titleKey: 'tier3Title', descKey: 'tier3Desc', badge: { en: 'Openings', id: 'Pembukaan' } },
  { tier: 4, titleKey: 'tier4Title', descKey: 'tier4Desc', badge: { en: 'Intermediate', id: 'Menengah' } },
  { tier: 5, titleKey: 'tier5Title', descKey: 'tier5Desc', badge: { en: 'Mastery', id: 'Mahir' } },
]

const GREEN = '#137356'
const RED = '#bc3836'
const GOLD = '#d48d11'

export const MICRO_LESSONS: MicroLesson[] = [
  // ==================== TIER 1 ====================
  {
    id: 'lesson-safety',
    tier: 1,
    icon: 'K',
    title: { en: 'Safety First: Free Pieces & Checks', id: 'Keamanan Utama: Perwira Gratis & Skak' },
    summary: {
      en: 'Learn the #1 habit before every move: spot loose pieces and protect your king.',
      id: 'Pelajari kebiasaan #1 sebelum melangkah: temukan perwira tak terjaga dan lindungi raja.',
    },
    steps: [
      {
        fen: '4k3/8/8/3b4/8/2N5/8/4K3 w - - 0 1',
        prompt: {
          en: 'Before planning an attack, scan the board: can White win a free piece right now?',
          id: 'Sebelum menyusun serangan, pindai papan: bisakah Putih merebut perwira gratis sekarang?',
        },
        hint: {
          en: 'Check where your knight on c3 can jump.',
          id: 'Cek ke petak mana saja kuda di c3 bisa melompat.',
        },
        accepted: [
          {
            san: 'Nxd5',
            feedback: {
              en: 'Spot on! The bishop on d5 had zero defenders. Always scan for undefended enemy pieces.',
              id: 'Tepat sekali! Gajah di d5 tidak dijaga siapa pun. Selalu pindai perwira lawan yang tak terjaga.',
            },
            arrows: [{ from: 'c3', to: 'd5', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Look closer at d5 — Black’s bishop is completely undefended!',
          id: 'Lihat lebih dekat petak d5 — gajah Hitam sama sekali tidak terjaga!',
        },
      },
      {
        fen: '4r2k/8/8/8/2B5/8/8/4K3 w - - 0 1',
        prompt: {
          en: 'Now Black’s rook checks your king! Keep your bishop safe while stopping the check.',
          id: 'Sekarang benteng Hitam menskak raja Anda! Hentikan skak tanpa kehilangan gajah.',
        },
        hint: {
          en: 'You can either block with your bishop or step the king away — try blocking on e2!',
          id: 'Anda bisa menghalangi dengan gajah di e2 untuk menutup lajur e!',
        },
        accepted: [
          {
            san: 'Be2',
            feedback: {
              en: 'Great defense! Blocking with Be2 shields the king and keeps your bishop safely defended by the king.',
              id: 'Pertahanan mantap! Be2 menutup skak sekaligus membuat gajah aman dijaga raja.',
            },
            arrows: [{ from: 'c4', to: 'e2', color: GREEN }],
          },
          {
            san: 'Kf1',
            feedback: {
              en: 'Safe escape! Stepping out of check works too (Be2 also blocks cleanly).',
              id: 'Aman! Raja keluar dari skak juga sah (Be2 juga opsi blok yang sangat rapi).',
            },
          },
          {
            san: 'Kd1',
            feedback: {
              en: 'Safe escape! Stepping away from the e-file keeps your king out of danger.',
              id: 'Aman! Menjauh dari lajur e menjaga raja tetap aman.',
            },
          },
          {
            san: 'Kd2',
            feedback: {
              en: 'Safe escape! Keeping the king active while leaving the e-file works well.',
              id: 'Aman! Raja aktif sambil keluar dari lajur e.',
            },
          },
          {
            san: 'Kf2',
            feedback: {
              en: 'Safe escape! Moving off the e-file neutralizes the check.',
              id: 'Aman! Keluar dari lajur e menghentikan ancaman skak.',
            },
          },
        ],
        fallbackFeedback: {
          en: 'Remember the three ways out of check: Capture, Block, or Move the King.',
          id: 'Ingat 3 cara keluar dari skak: Makan, Halangi, atau Geser Raja.',
        },
      },
    ],
  },
  {
    id: 'lesson-values',
    tier: 1,
    icon: 'Q',
    title: { en: 'Piece Values & Good Trades', id: 'Nilai Bidak & Pertukaran Untung' },
    summary: {
      en: 'Master piece values (P=1, N/B=3, R=5, Q=9) so you always make winning captures.',
      id: 'Kuasai nilai bidak (P=1, K/G=3, B=5, M=9) agar selalu mengambil pertukaran yang menguntungkan.',
    },
    steps: [
      {
        fen: '6k1/5ppp/8/4r3/8/2B5/5PPP/6K1 w - - 0 1',
        prompt: {
          en: 'A Rook (5) is worth more than a Bishop (3). Capture Black’s undefended Rook on e5!',
          id: 'Benteng (5) jauh lebih berharga dari Gajah (3). Makan Benteng Hitam yang tak terjaga di e5!',
        },
        hint: {
          en: 'Follow the dark-square diagonal from c3 to e5.',
          id: 'Ikuti diagonal petak gelap dari c3 menuju e5.',
        },
        accepted: [
          {
            san: 'Bxe5',
            feedback: {
              en: 'Great eye! Winning a free Rook (+5) decides most games right away.',
              id: 'Jeli sekali! Merebut Benteng gratis (+5) langsung memberi keunggulan telak.',
            },
            arrows: [{ from: 'c3', to: 'e5', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Slide your bishop from c3 to capture the rook on e5.',
          id: 'Geser gajah Anda dari c3 untuk memakan benteng di e5.',
        },
      },
      {
        fen: '6k1/5ppp/3p4/4r3/8/2B5/4QPPP/6K1 w - - 0 1',
        prompt: {
          en: 'Now Black’s d6 pawn protects e5! Which piece should capture e5 so White WINS the exchange instead of losing the Queen (9)?',
          id: 'Sekarang pion d6 menjaga e5! Bidak mana yang harus memakan e5 agar Putih UNTUNG pertukaran, bukan kehilangan Menteri (9)?',
        },
        hint: {
          en: 'Trade your 3-point Bishop for their 5-point Rook (+2 profit) — do NOT use your 9-point Queen!',
          id: 'Tukar Gajah (3) dengan Benteng (5) agar untung +2 — JANGAN pakai Menteri (9)!',
        },
        accepted: [
          {
            san: 'Bxe5',
            reply: 'dxe5',
            feedback: {
              en: 'Smart trade! Losing a Bishop (3) to win a Rook (5) is a +2 "exchange win".',
              id: 'Pertukaran cerdas! Menukar Gajah (3) demi Benteng (5) memberi keuntungan materi +2.',
            },
            arrows: [{ from: 'c3', to: 'e5', color: GREEN }],
          },
        ],
        traps: [
          {
            san: 'Qxe5',
            feedback: {
              en: 'Oops! After dxe5, you lost a 9-point Queen for a 5-point Rook (−4)! Always capture with the lower-value piece first.',
              id: 'Aduh! Setelah dxe5, Anda kehilangan Menteri (9) demi Benteng (5) (−4)! Selalu makan dengan bidak bernilai lebih kecil dulu.',
            },
            arrows: [{ from: 'd6', to: 'e5', color: RED }],
          },
        ],
        fallbackFeedback: {
          en: 'Compare Bishop (3) vs Queen (9) — capture e5 with your Bishop!',
          id: 'Bandingkan Gajah (3) vs Menteri (9) — makan e5 dengan Gajah!',
        },
      },
    ],
  },
  {
    id: 'lesson-special-rules',
    tier: 1,
    icon: 'R',
    title: { en: 'Special Rules: Castling & En Passant', id: 'Aturan Khusus: Rokade & En Passant' },
    summary: {
      en: 'Practice the two special rules that surprise beginners: Castling to safety and En Passant.',
      id: 'Latih dua aturan khusus yang sering membingungkan pemula: Rokade dan En Passant.',
    },
    steps: [
      {
        fen: '4r1k1/ppp2ppp/8/8/4p3/4P3/PPP2PPP/R3K2R w KQ - 0 1',
        prompt: {
          en: 'Castle kingside (move King two squares toward the h1 Rook) to get off the open e-file!',
          id: 'Lakukan rokade pendek (geser Raja 2 petak ke arah Benteng h1) untuk keluar dari lajur e!',
        },
        hint: {
          en: 'Drag or tap your King from e1 to g1 — the Rook jumps to f1 automatically.',
          id: 'Seret atau ketuk Raja dari e1 ke g1 — Benteng otomatis melompat ke f1.',
        },
        accepted: [
          {
            san: 'O-O',
            feedback: {
              en: 'Safe and sound! Castling protects your king and activates your rook in one turn.',
              id: 'Aman! Rokade melindungi raja sekaligus mengaktifkan benteng dalam satu giliran.',
            },
            arrows: [{ from: 'e1', to: 'g1', color: GREEN }],
          },
          {
            san: 'O-O-O',
            feedback: {
              en: 'Queenside castling works too! Your rook immediately takes the open d-file.',
              id: 'Rokade panjang juga keren! Benteng langsung aktif menguasai lajur d.',
            },
            arrows: [{ from: 'e1', to: 'c1', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Move your King two squares toward a corner Rook (e1 → g1 or e1 → c1).',
          id: 'Geser Raja Anda dua petak ke arah salah satu Benteng (e1 → g1 atau e1 → c1).',
        },
      },
      {
        fen: '6k1/5ppp/8/3pP3/8/8/5PPP/6K1 w - d6 0 1',
        prompt: {
          en: 'Black just moved d7–d5 two squares past your e5 pawn. Capture it en passant on d6!',
          id: 'Hitam baru saja mendorong d7–d5 melewati pion e5 Anda. Makan secara en passant di d6!',
        },
        hint: {
          en: 'Move your e5 pawn diagonally onto the empty d6 square.',
          id: 'Gerakkan pion e5 secara diagonal ke petak kosong d6.',
        },
        accepted: [
          {
            san: 'exd6',
            feedback: {
              en: 'Nice! En passant lets a pawn on the 5th rank capture an enemy pawn that just jumped two squares past it.',
              id: 'Mantap! En passant mengizinkan pion di baris ke-5 memakan pion lawan yang baru melompat dua petak melewatinya.',
            },
            arrows: [{ from: 'e5', to: 'd6', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Move the e5 pawn diagonally to d6 to execute en passant!',
          id: 'Geser pion e5 secara diagonal ke d6 untuk melakukan en passant!',
        },
      },
    ],
  },

  // ==================== TIER 2 ====================
  {
    id: 'lesson-fork-pin',
    tier: 2,
    icon: 'N',
    title: { en: 'Forks, Pins & Back-Rank Mates', id: 'Garpu, Ikatan & Mat Baris Belakang' },
    summary: {
      en: 'Master the three tactical patterns that decide most beginner and club games.',
      id: 'Kuasai tiga pola taktik yang paling sering menentukan kemenangan partai catur.',
    },
    steps: [
      {
        fen: 'r3k3/8/8/3N4/8/8/8/6K1 w - - 0 1',
        prompt: {
          en: 'A fork attacks two targets at once. Jump the knight to attack both king and rook!',
          id: 'Garpu menyerang dua target sekaligus. Lompatkan kuda untuk menyerang raja dan benteng!',
        },
        hint: {
          en: 'Which square checks e8 and threatens a8 at the same time?',
          id: 'Petak mana yang menskak e8 dan mengancam a8 bersamaan?',
        },
        accepted: [
          {
            san: 'Nc7+',
            feedback: {
              en: 'Textbook royal fork! Because the king must move, White wins the rook on a8 next.',
              id: 'Garpu raja sempurna! Karena raja wajib menghindar, Putih memenangkan benteng a8.',
            },
            arrows: [
              { from: 'c7', to: 'e8', color: GREEN },
              { from: 'c7', to: 'a8', color: GOLD },
            ],
          },
        ],
        fallbackFeedback: {
          en: 'Find a knight square that attacks BOTH e8 and a8.',
          id: 'Cari petak lompatan kuda yang menyerang e8 DAN a8 sekaligus.',
        },
      },
      {
        fen: '4k3/8/4n3/8/8/8/8/R5K1 w - - 0 1',
        prompt: {
          en: 'A pin freezes a piece in front of its king. Use your rook to pin Black’s knight!',
          id: 'Ikatan (pin) membekukan perwira di depan rajanya. Gunakan benteng untuk mengikat kuda Hitam!',
        },
        hint: {
          en: 'Bring your rook onto the same file as the knight and king.',
          id: 'Bawa benteng Anda ke lajur yang sama dengan kuda dan raja Hitam.',
        },
        accepted: [
          {
            san: 'Re1',
            feedback: {
              en: 'Locked down! The e6 knight cannot move without exposing its king to check.',
              id: 'Terkunci! Kuda di e6 tidak bisa berpindah karena akan membuka skak terhadap rajanya.',
            },
            arrows: [
              { from: 'e1', to: 'e6', color: GREEN },
              { from: 'e6', to: 'e8', color: RED, dashed: true },
            ],
          },
        ],
        fallbackFeedback: {
          en: 'Slide the rook to the e-file to align with the knight and king.',
          id: 'Geser benteng ke lajur e agar segaris dengan kuda dan raja.',
        },
      },
      {
        fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
        prompt: {
          en: 'Black’s pawns trap their own king on the 8th rank. Deliver checkmate in one!',
          id: 'Pion Hitam mengurung rajanya sendiri di baris ke-8. Berikan skakmat dalam 1 langkah!',
        },
        hint: {
          en: 'Send the rook all the way to the 8th rank.',
          id: 'Luncurkan benteng sampai ke baris ke-8.',
        },
        accepted: [
          {
            san: 'Rd8#',
            feedback: {
              en: 'Back-rank checkmate! Always notice when a castled king has no escape square.',
              id: 'Skakmat baris belakang! Selalu waspadai raja yang sudah rokade tanpa petak kabur.',
            },
            arrows: [{ from: 'd8', to: 'g8', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Look at the 8th rank — can your rook deliver check there?',
          id: 'Lihat baris ke-8 — bisakah benteng Anda memberi skak di sana?',
        },
      },
    ],
  },
  {
    id: 'lesson-skewer-discovered',
    tier: 2,
    icon: 'B',
    title: { en: 'Skewers & Discovered Attacks', id: 'Tusukan (Skewer) & Serangan Terbuka' },
    summary: {
      en: 'Spot hidden x-ray lines so one move creates two threats your opponent cannot stop.',
      id: 'Temukan garis tembus tersembunyi agar satu langkah menciptakan dua ancaman yang tak terbendung.',
    },
    steps: [
      {
        fen: '4q3/8/8/4k3/8/8/7K/R7 w - - 0 1',
        prompt: {
          en: 'A Skewer is a reverse pin: attack the MORE valuable piece (the King) first so it must step aside and expose the Queen!',
          id: 'Tusukan (Skewer) adalah kebalikan pin: serang bidak yang LEBIH berharga (Raja) dulu agar ia menyingkir dan membuka Menteri di belakangnya!',
        },
        hint: {
          en: 'Slide your rook to the e-file to check the king.',
          id: 'Geser benteng ke lajur e untuk menskak raja.',
        },
        accepted: [
          {
            san: 'Re1+',
            feedback: {
              en: 'Bullseye! The king must move off the e-file and White wins the Black queen next.',
              id: 'Tepat sasaran! Raja terpaksa meninggalkan lajur e dan Putih merebut menteri Hitam.',
            },
            arrows: [{ from: 'e1', to: 'e5', color: GREEN }, { from: 'e5', to: 'e8', color: GOLD, dashed: true }],
          },
        ],
        fallbackFeedback: {
          en: 'Use Re1+ to line up against both the king and queen on the e-file.',
          id: 'Gunakan Re1+ agar segaris dengan raja dan menteri di lajur e.',
        },
      },
      {
        fen: '4k3/8/r7/8/8/8/4B3/4R1K1 w - - 0 1',
        prompt: {
          en: 'Move the bishop to capture Black’s rook while uncovering a hidden check from your e1 rook!',
          id: 'Geser gajah untuk memakan benteng Hitam sambil membuka skak tersembunyi dari benteng e1!',
        },
        hint: {
          en: 'Your e2 bishop can take on a6 while revealing check on e8.',
          id: 'Gajah e2 bisa memakan di a6 sekaligus membuka skak ke e8.',
        },
        accepted: [
          {
            san: 'Bxa6+',
            feedback: {
              en: 'Discovered check! Black must answer the rook check and cannot recapture your bishop.',
              id: 'Skak terbuka! Hitam wajib mengatasi skak benteng dan tak sempat membalas makan gajah.',
            },
            arrows: [{ from: 'e2', to: 'a6', color: GREEN }, { from: 'e1', to: 'e8', color: RED }],
          },
        ],
        fallbackFeedback: {
          en: 'Capture the a6 rook with your bishop (Bxa6+) to reveal the rook’s check!',
          id: 'Makan benteng a6 dengan gajah (Bxa6+) untuk membuka skak benteng!',
        },
      },
    ],
  },

  // ==================== TIER 3: INTERACTIVE OPENINGS ====================
  {
    id: 'lesson-italian',
    tier: 3,
    icon: 'B',
    title: { en: 'Italian Game: Center & f7 Pressure', id: 'Pembukaan Italia: Pusat & Tekanan f7' },
    summary: {
      en: 'Play out the Italian Game interactively — learn why Bc4 targets f7 and how Black defends.',
      id: 'Mainkan Pembukaan Italia secara interaktif — pahami target f7 dan cara Hitam bertahan.',
    },
    steps: [
      {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        prompt: {
          en: 'Start by claiming the center and opening diagonals for both your queen and f1 bishop.',
          id: 'Mulai dengan menguasai pusat dan membuka diagonal untuk menteri serta gajah f1.',
        },
        hint: {
          en: 'Push the king’s pawn two squares forward.',
          id: 'Majukan pion raja dua petak ke depan.',
        },
        accepted: [
          {
            san: 'e4',
            reply: 'e5',
            feedback: {
              en: 'Classic! 1.e4 claims central space and frees the f1 bishop. Black answers symmetrically with 1...e5.',
              id: 'Klasik! 1.e4 menguasai ruang pusat dan membuka jalan gajah f1. Hitam membalas 1...e5.',
            },
            arrows: [{ from: 'e2', to: 'e4', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'For the Italian Game, start with 1.e4 to open the f1-a6 diagonal.',
          id: 'Untuk Pembukaan Italia, mulai dengan 1.e4 agar diagonal f1-a6 terbuka.',
        },
      },
      {
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        prompt: {
          en: 'Develop a knight toward the center while immediately attacking Black’s e5 pawn.',
          id: 'Kembangkan kuda ke arah pusat sambil langsung menyerang pion e5 Hitam.',
        },
        hint: {
          en: 'Which knight develops naturally and attacks e5?',
          id: 'Kuda mana yang berkembang secara alami sekaligus menyerang e5?',
        },
        accepted: [
          {
            san: 'Nf3',
            reply: 'Nc6',
            feedback: {
              en: 'Excellent! 2.Nf3 develops with a threat, and Black defends e5 with 2...Nc6.',
              id: 'Bagus! 2.Nf3 berkembang dengan ancaman, dan Hitam membela e5 lewat 2...Nc6.',
            },
            arrows: [{ from: 'f3', to: 'e5', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Develop the kingside knight to f3 to attack e5 and prepare castling.',
          id: 'Kembangkan kuda sayap raja ke f3 untuk menyerang e5 dan menyiapkan rokade.',
        },
      },
      {
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        prompt: {
          en: 'Develop the light-squared bishop so it aims straight at f7 — Black’s weakest square.',
          id: 'Kembangkan gajah petak terang agar langsung membidik f7 — petak terlemah Hitam.',
        },
        hint: {
          en: 'Place your f1 bishop on the a2-g8 diagonal.',
          id: 'Letakkan gajah f1 di diagonal a2-g8.',
        },
        accepted: [
          {
            san: 'Bc4',
            feedback: {
              en: 'Welcome to the Italian Game! Bc4 pressures f7 (protected only by Black’s king) and clears the way to castle.',
              id: 'Inilah Pembukaan Italia! Bc4 menekan f7 (hanya dijaga raja Hitam) dan membuka jalan rokade.',
            },
            arrows: [{ from: 'c4', to: 'f7', color: GOLD }],
          },
        ],
        fallbackFeedback: {
          en: 'Aim the f1 bishop at f7 by playing Bc4.',
          id: 'Arahkan gajah f1 ke f7 dengan memainkan Bc4.',
        },
      },
      {
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        orientation: 'b',
        prompt: {
          en: 'Now switch to Black! Develop a piece solidly to fight for the center and prepare castling.',
          id: 'Sekarang giliran Anda sebagai Hitam! Kembangkan perwira dengan solid untuk merebut pusat dan bersiap rokade.',
        },
        hint: {
          en: 'Both Bc5 (Giuoco Piano) and Nf6 (Two Knights Defense) are strong, principled replies.',
          id: 'Baik Bc5 (Giuoco Piano) maupun Nf6 (Pertahanan Dua Kuda) adalah balasan kuat dan berprinsip.',
        },
        accepted: [
          {
            san: 'Bc5',
            feedback: {
              en: 'Giuoco Piano! 3...Bc5 mirrors White’s pressure on f2 and gets ready to castle quickly.',
              id: 'Giuoco Piano! 3...Bc5 membalas tekanan ke f2 dan siap segera rokade.',
            },
            arrows: [{ from: 'c5', to: 'f2', color: GREEN }],
          },
          {
            san: 'Nf6',
            feedback: {
              en: 'Two Knights Defense! 3...Nf6 develops actively and counter-attacks White’s e4 pawn.',
              id: 'Pertahanan Dua Kuda! 3...Nf6 berkembang aktif sekaligus menyerang balik pion e4 Putih.',
            },
            arrows: [{ from: 'f6', to: 'e4', color: GREEN }],
          },
        ],
        traps: [
          {
            san: 'f6',
            feedback: {
              en: 'Careful! 3...f6 weakens the king’s diagonal (e8-h5) and blocks the g8 knight’s best square.',
              id: 'Hati-hati! 3...f6 melemahkan diagonal raja (e8-h5) dan menghalangi petak terbaik kuda g8.',
            },
            arrows: [{ from: 'd1', to: 'h5', color: RED, dashed: true }],
          },
          {
            san: 'h6',
            feedback: {
              en: 'Too slow! Pushing edge pawns leaves your kingside undeveloped while White prepares to castle.',
              id: 'Terlalu lambat! Mendorong pion pinggir menunda perkembangan perwira saat Putih bersiap rokade.',
            },
          },
        ],
        fallbackFeedback: {
          en: 'Develop a kingside piece (try Bc5 or Nf6) so Black can castle safely.',
          id: 'Kembangkan perwira sayap raja (coba Bc5 atau Nf6) agar Hitam bisa segera rokade.',
        },
      },
    ],
  },
  {
    id: 'lesson-petrov',
    tier: 3,
    icon: 'N',
    title: { en: 'Russian Defense: Counter-Attack Trap', id: 'Pertahanan Rusia: Jebakan Serangan Balik' },
    summary: {
      en: 'See why copying moves blindly in the Petrov Defense loses a queen or piece.',
      id: 'Lihat mengapa meniru langkah secara membabi buta di Pertahanan Petrov bisa berakibat fatal.',
    },
    steps: [
      {
        fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        prompt: {
          en: 'Black played 2...Nf6, counter-attacking e4 instead of defending e5. Capture the pawn!',
          id: 'Hitam memainkan 2...Nf6, menyerang balik e4 alih-alih menjaga e5. Ambil pion e5!',
        },
        hint: {
          en: 'Your knight on f3 can capture e5.',
          id: 'Kuda Anda di f3 bisa memakan pion di e5.',
        },
        accepted: [
          {
            san: 'Nxe5',
            feedback: {
              en: 'Good! Now watch the famous trap if Black copies you immediately with 3...Nxe4.',
              id: 'Bagus! Sekarang lihat jebakan terkenal jika Hitam langsung meniru dengan 3...Nxe4.',
            },
            arrows: [{ from: 'f3', to: 'e5', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Capture the undefended pawn on e5 with Nxe5.',
          id: 'Makan pion tak terjaga di e5 dengan Nxe5.',
        },
      },
      {
        fen: 'rnbqkb1r/pppp1ppp/8/4N3/4n3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4',
        prompt: {
          en: 'Black greedily copied with 3...Nxe4! How does White exploit the open e-file right now?',
          id: 'Hitam serakah meniru dengan 3...Nxe4! Bagaimana Putih menghukum lajur e yang terbuka sekarang?',
        },
        hint: {
          en: 'Attack the e4 knight while aligning against Black’s king on e8.',
          id: 'Serang kuda di e4 sekaligus mengarah ke raja Hitam di e8.',
        },
        accepted: [
          {
            san: 'Qe2',
            feedback: {
              en: 'Sharp! If Black retreats the knight, 5.Nc6+ wins the Black queen with a discovered check! (Black should have played 3...d6 first.)',
              id: 'Tajam! Jika kuda Hitam mundur, 5.Nc6+ memenangkan menteri Hitam lewat skak terbuka! (Seharusnya Hitam main 3...d6 dulu.)',
            },
            arrows: [
              { from: 'e2', to: 'e4', color: GREEN },
              { from: 'e2', to: 'e8', color: GOLD, dashed: true },
            ],
          },
        ],
        fallbackFeedback: {
          en: 'Bring your queen to the e-file to pin the e4 knight toward Black’s king!',
          id: 'Bawa menteri Anda ke lajur e untuk menekan kuda e4 mengarah ke raja Hitam!',
        },
      },
    ],
  },
  {
    id: 'lesson-queens-gambit',
    tier: 3,
    icon: 'Q',
    title: { en: "Queen's Gambit: Fighting for the Center", id: 'Gambit Menteri: Merebut Pusat' },
    summary: {
      en: 'Offer a wing pawn to deflect Black’s central pawn and build a broad center.',
      id: 'Tawarkan pion sayap untuk mengalihkan pion pusat Hitam dan membangun pusat yang kokoh.',
    },
    steps: [
      {
        fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',
        prompt: {
          en: 'After 1.d4 d5, challenge Black’s d5 pawn with a flank pawn so White can take over the center.',
          id: 'Setelah 1.d4 d5, tantang pion d5 Hitam dengan pion sayap agar Putih dapat menguasai pusat.',
        },
        hint: {
          en: 'Push the c-pawn two squares to attack d5.',
          id: 'Majukan pion c dua petak untuk menyerang d5.',
        },
        accepted: [
          {
            san: 'c4',
            feedback: {
              en: "That's the Queen's Gambit! If Black takes dxc4, White gets a strong center with e4 and regains the pawn easily.",
              id: 'Inilah Gambit Menteri! Jika Hitam memakan dxc4, Putih membangun pusat kuat lewat e4 dan mudah merebut pion kembali.',
            },
            arrows: [{ from: 'c4', to: 'd5', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Challenge the d5 pawn using your c-pawn (2.c4).',
          id: 'Tantang pion d5 menggunakan pion c Anda (2.c4).',
        },
      },
      {
        fen: 'rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
        prompt: {
          en: 'Black accepted with 2...dxc4. Now take full control of the center (or develop calmly)!',
          id: 'Hitam menerima dengan 2...dxc4. Sekarang ambil kendali penuh di pusat (atau kembangkan perwira dengan tenang)!',
        },
        hint: {
          en: 'e4 seizes the whole center and opens your bishop to win c4 back; Nf3 and e3 are also strong.',
          id: 'e4 menguasai seluruh pusat dan membuka gajah untuk merebut c4; Nf3 dan e3 juga sangat kuat.',
        },
        accepted: [
          {
            san: 'e4',
            feedback: {
              en: 'Ambitious and strong! White dominates d4+e4 and threatens Bxc4 with rapid development.',
              id: 'Ambisius dan kuat! Putih mendominasi d4+e4 dan mengancam Bxc4 dengan perkembangan cepat.',
            },
            arrows: [{ from: 'f1', to: 'c4', color: GOLD }],
          },
          {
            san: 'e3',
            feedback: {
              en: 'Solid! 3.e3 immediately threatens Bxc4 and keeps the center rock-solid.',
              id: 'Solid! 3.e3 langsung mengancam Bxc4 sambil menjaga pusat tetap kokoh.',
            },
            arrows: [{ from: 'f1', to: 'c4', color: GREEN }],
          },
          {
            san: 'Nf3',
            feedback: {
              en: 'Flexible! 3.Nf3 stops ...e5 while keeping e3 and Bxc4 ready.',
              id: 'Fleksibel! 3.Nf3 mencegah ...e5 sambil menyiapkan e3 dan Bxc4.',
            },
          },
        ],
        traps: [
          {
            san: 'Qa4+',
            feedback: {
              en: 'Careful — bringing the queen out early lets Black develop with tempo (3...Nc6 or 3...c6).',
              id: 'Hati-hati — mengeluarkan menteri terlalu dini memberi Hitam tempo pengembangan (3...Nc6 atau 3...c6).',
            },
          },
        ],
        fallbackFeedback: {
          en: 'Try grabbing central space with e4, opening the bishop with e3, or developing Nf3.',
          id: 'Coba kuasai pusat dengan e4, buka gajah lewat e3, atau kembangkan Nf3.',
        },
      },
    ],
  },
  {
    id: 'lesson-scholars-defense',
    tier: 3,
    icon: 'K',
    title: { en: "Defending Scholar's Mate (Qh5)", id: 'Menangkis Mat Empat Langkah (Qh5)' },
    summary: {
      en: 'Never lose in 4 moves again — calmly defend e5 and f7 while gaining tempo against White’s early queen.',
      id: 'Jangan pernah kalah dalam 4 langkah lagi — jaga e5 dan f7 dengan tenang sambil mengusir menteri Putih.',
    },
    steps: [
      {
        fen: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2',
        orientation: 'b',
        prompt: {
          en: 'White played 2.Qh5 attacking e5 (NOT f7 yet!). Defend e5 first while developing a piece — do NOT push g6 yet!',
          id: 'Putih main 2.Qh5 menyerang e5 (BELUM f7!). Bela e5 dulu sambil mengembangkan perwira — JANGAN dorong g6 dulu!',
        },
        hint: {
          en: 'Develop the b8 knight to protect e5.',
          id: 'Kembangkan kuda b8 untuk melindungi e5.',
        },
        accepted: [
          {
            san: 'Nc6',
            reply: 'Bc4',
            feedback: {
              en: 'Calm and accurate! 2...Nc6 defends e5 cleanly. Now White plays 3.Bc4 threatening Qxf7#!',
              id: 'Tenang dan akurat! 2...Nc6 menjaga e5 dengan rapi. Kini Putih main 3.Bc4 mengancam Qxf7#!',
            },
            arrows: [{ from: 'c6', to: 'e5', color: GREEN }],
          },
        ],
        traps: [
          {
            san: 'g6',
            feedback: {
              en: 'Too early! After 2...g6?, 3.Qxe5+ forks your king AND your h8 rook!',
              id: 'Terlalu cepat! Setelah 2...g6?, 3.Qxe5+ menggarpu raja DAN benteng h8 Anda!',
            },
            arrows: [{ from: 'h5', to: 'e5', color: RED }, { from: 'e5', to: 'h8', color: RED, dashed: true }],
          },
        ],
        fallbackFeedback: {
          en: 'Protect e5 first by developing Nc6!',
          id: 'Lindungi e5 terlebih dahulu dengan Nc6!',
        },
      },
      {
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
        orientation: 'b',
        prompt: {
          en: 'NOW White threatens Qxf7#! Push the pawn that blocks the queen and kicks her away.',
          id: 'SEKARANG Putih mengancam Qxf7#! Dorong pion yang menutup jalur menteri sekaligus mengusirnya.',
        },
        hint: {
          en: 'Push g7 to g6 — e5 is already protected by your c6 knight!',
          id: 'Dorong g7 ke g6 — e5 kini sudah aman dijaga kuda c6!',
        },
        accepted: [
          {
            san: 'g6',
            feedback: {
              en: 'Perfect! Now after 4.Qf3 Nf6, Black has zero danger and a huge lead in development.',
              id: 'Sempurna! Setelah 4.Qf3 Nf6, Hitam benar-benar aman dan unggul jauh dalam perkembangan perwira.',
            },
            arrows: [{ from: 'g6', to: 'h5', color: GREEN }],
          },
          {
            san: 'Qe7',
            feedback: {
              en: 'Solid! Qe7 also guards f7 cleanly, though g6 gains extra tempo against White’s queen.',
              id: 'Solid! Qe7 juga melindungi f7 dengan aman, sementara g6 memberi tempo tambahan mengusir menteri.',
            },
          },
        ],
        traps: [
          {
            san: 'Nf6',
            feedback: {
              en: 'Watch out! 3...Nf6?? allows 4.Qxf7# immediate checkmate!',
              id: 'Awas! 3...Nf6?? langsung terkena skakmat 4.Qxf7#!',
            },
            arrows: [{ from: 'h5', to: 'f7', color: RED }],
          },
        ],
        fallbackFeedback: {
          en: 'Stop Qxf7# by pushing g6!',
          id: 'Hentikan Qxf7# dengan mendorong pion g6!',
        },
      },
    ],
  },

  // ==================== TIER 4 ====================
  {
    id: 'lesson-forcing',
    tier: 4,
    icon: 'R',
    title: { en: 'Forcing Moves: Checks, Captures, Threats', id: 'Langkah Paksa: Skak, Tangkapan, Ancaman' },
    summary: {
      en: 'Train the golden calculation order (CCT) to spot multi-move combinations.',
      id: 'Latih urutan kalkulasi emas (Skak, Tangkapan, Ancaman) untuk menemukan kombinasi.',
    },
    steps: [
      {
        fen: '3q2k1/5p2/8/6N1/8/8/8/1K5R w - - 0 1',
        prompt: {
          en: 'Start your scan with CHECKS. Which sacrifice forces Black’s king onto a knight-fork square?',
          id: 'Awali pemindaian dari SKAK. Pengorbanan mana yang memaksa raja Hitam masuk ke petak garpu kuda?',
        },
        hint: {
          en: 'What happens if White checks on h8?',
          id: 'Apa yang terjadi jika Putih memberi skak di h8?',
        },
        accepted: [
          {
            san: 'Rh8+',
            reply: 'Kxh8',
            feedback: {
              en: 'Forced! Black had to play Kxh8. Now finish the combination!',
              id: 'Terpaksa! Hitam harus memainkan Kxh8. Sekarang selesaikan kombinasinya!',
            },
            arrows: [{ from: 'h1', to: 'h8', color: GREEN }],
          },
        ],
        fallbackFeedback: {
          en: 'Check every forcing check first — look at the h-file!',
          id: 'Periksa semua langkah skak lebih dulu — lihat lajur h!',
        },
      },
      {
        fen: '3q3k/5p2/8/6N1/8/8/8/1K6 w - - 0 2',
        prompt: {
          en: 'Black’s king is now on h8. Deliver the royal fork!',
          id: 'Raja Hitam kini berada di h8. Lancarkan garpu rajanya!',
        },
        hint: {
          en: 'Capture f7 with your knight.',
          id: 'Makan f7 dengan kuda Anda.',
        },
        accepted: [
          {
            san: 'Nxf7+',
            feedback: {
              en: 'Brilliant! Always look one move past an apparent sacrifice — forcing moves reduce your opponent’s replies.',
              id: 'Brilian! Selalu lihat satu langkah setelah pengorbanan — langkah paksa mempersempit balasan lawan.',
            },
            arrows: [
              { from: 'f7', to: 'h8', color: GREEN },
              { from: 'f7', to: 'd8', color: GOLD },
            ],
          },
        ],
        fallbackFeedback: {
          en: 'Use the knight on g5 to fork the h8 king and d8 queen.',
          id: 'Gunakan kuda g5 untuk menggarpu raja h8 dan menteri d8.',
        },
      },
    ],
  },

  // ==================== TIER 5 ====================
  {
    id: 'lesson-opposition',
    tier: 5,
    icon: 'P',
    title: { en: 'King Opposition & Mating Nets', id: 'Oposisi Raja & Jaring Skakmat' },
    summary: {
      en: 'Use your king as an active weapon to seal escape squares in endgames.',
      id: 'Gunakan raja sebagai senjata aktif untuk menutup petak kabur di akhir permainan.',
    },
    steps: [
      {
        fen: '8/8/8/8/8/1R4K1/8/6k1 w - - 19 16',
        prompt: {
          en: 'White’s king stands directly opposite Black’s king (opposition), blocking f2, g2, and h2. Finish the mate!',
          id: 'Raja Putih berdiri tepat berhadapan dengan raja Hitam (oposisi), menutup f2, g2, dan h2. Selesaikan skakmatnya!',
        },
        hint: {
          en: 'Drop your rook onto the 1st rank.',
          id: 'Turunkan benteng Anda ke baris pertama.',
        },
        accepted: [
          {
            san: 'Rb1#',
            feedback: {
              en: 'Checkmate! In rook endgames, your king acts like a wall while the rook delivers the final blow.',
              id: 'Skakmat! Di akhir permainan benteng, raja bertindak sebagai dinding sementara benteng memberi pukulan terakhir.',
            },
            arrows: [
              { from: 'b1', to: 'g1', color: GREEN },
              { from: 'g3', to: 'g1', color: GOLD, dashed: true },
            ],
          },
        ],
        fallbackFeedback: {
          en: 'Your king already cuts off the 2nd rank — check with the rook on the 1st rank!',
          id: 'Raja Anda sudah menutup baris ke-2 — beri skak dengan benteng di baris pertama!',
        },
      },
      {
        fen: '8/k1P5/2K5/8/8/8/8/8 w - - 0 1',
        prompt: {
          en: 'Watch out for stalemate! Promote your pawn WITHOUT stalemating Black’s king.',
          id: 'Awas remis buntu! Promosikan pion TANPA membuat raja Hitam remis buntu.',
        },
        hint: {
          en: 'A queen would control a6 and cause stalemate. Which piece leaves a6 open?',
          id: 'Menteri akan menguasai a6 dan menyebabkan remis buntu. Perwira apa yang membiarkan a6 tetap terbuka?',
        },
        accepted: [
          {
            san: 'c8=R',
            reply: 'Ka6',
            feedback: {
              en: 'Clever underpromotion! Black is forced to play Ka6, and Ra8# mates next move.',
              id: 'Promosi cerdas! Hitam terpaksa main Ka6, lalu Ra8# skakmat di langkah berikutnya.',
            },
            arrows: [{ from: 'c8', to: 'a8', color: GREEN }],
          },
        ],
        traps: [
          {
            san: 'c8=Q',
            feedback: {
              en: 'Stalemate! The queen controls a6, leaving Black with no legal moves — a draw instead of a win.',
              id: 'Remis buntu! Menteri menguasai a6 sehingga Hitam tak punya langkah legal — seri alih-alih menang.',
            },
            arrows: [{ from: 'c8', to: 'a6', color: RED }],
          },
        ],
        fallbackFeedback: {
          en: 'Push c7 to c8 and choose Rook instead of Queen!',
          id: 'Dorong c7 ke c8 lalu pilih Benteng alih-alih Menteri!',
        },
      },
    ],
  },
]

export const SAMPLE_PGN = `[Event "Opera Game · Morphy 1858"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`

export const PLAYABLE_ENDGAMES: PlayableEndgame[] = [
  {
    id: 'eg-ladder',
    title: { en: 'Ladder Mate (2 Rooks vs King)', id: 'Mat Tangga (2 Benteng vs Raja)' },
    summary: {
      en: 'Use two rooks like alternating steps of a ladder to drive the Black king to the edge.',
      id: 'Gunakan dua benteng bergantian seperti anak tangga untuk mendorong raja Hitam ke tepi papan.',
    },
    goal: 'checkmate',
    fen: '8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1',
    playerColor: 'w',
    stockfishSkill: 6,
    targetMoves: 10,
    tip: {
      en: 'Alternate rank checks (Ra5+, Rb6+, Ra7+...) — if the king attacks a rook, slide it to the far side!',
      id: 'Beri skak baris bergantian (Ra5+, Rb6+, Ra7+...) — jika raja mendekati benteng, geser ke sisi jauh papan!',
    },
  },
  {
    id: 'eg-queen',
    title: { en: 'Queen + King vs King (No Stalemate!)', id: 'Menteri + Raja vs Raja (Anti Remis!)' },
    summary: {
      en: 'Shrink the box around Black’s king with your queen, then bring your king in for checkmate.',
      id: 'Kecilkan kotak ruang raja Hitam dengan menteri, lalu dekatkan raja Anda untuk skakmat tanpa remis buntu.',
    },
    goal: 'checkmate',
    fen: '8/8/8/4k3/8/8/4Q3/4K3 w - - 0 1',
    playerColor: 'w',
    stockfishSkill: 8,
    targetMoves: 14,
    tip: {
      en: 'Keep your queen a knight’s jump away to trap the king on the edge, leaving 2 escape squares until your king arrives.',
      id: 'Jaga jarak lompatan kuda dengan menteri agar raja terdesak ke tepi, sisakan 2 petak sampai raja Anda tiba.',
    },
  },
  {
    id: 'eg-rook',
    title: { en: 'Rook + King vs King (Opposition)', id: 'Benteng + Raja vs Raja (Oposisi)' },
    summary: {
      en: 'Cut off the enemy king, take direct opposition with your king, and sweep the rank with your rook.',
      id: 'Potong gerak raja lawan, ambil oposisi langsung dengan raja Anda, lalu sapu baris dengan benteng.',
    },
    goal: 'checkmate',
    fen: '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1',
    playerColor: 'w',
    stockfishSkill: 10,
    targetMoves: 18,
    tip: {
      en: 'When both kings face each other with 1 square between them (opposition), check with the rook to push the king back a rank!',
      id: 'Saat kedua raja berhadapan berjarak 1 petak (oposisi), beri skak benteng untuk memaksa raja mundur satu baris!',
    },
  },
  {
    id: 'eg-pawn-key',
    title: { en: 'King + Pawn Promotion (Key Squares)', id: 'Promosi Pion + Raja (Petak Kunci)' },
    summary: {
      en: 'Lead with your KING in front of the pawn! Reach the key squares and promote safely.',
      id: 'Pimpin dengan RAJA di depan pion! Kuasai petak kunci di depan pion dan promosikan dengan aman.',
    },
    goal: 'promote',
    fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',
    playerColor: 'w',
    stockfishSkill: 12,
    targetMoves: 12,
    tip: {
      en: 'Never push the pawn ahead of your king too early — walk your king to d6 or f6 first to seize opposition!',
      id: 'Jangan dorong pion mendahului raja terlalu cepat — bawa raja ke d6 atau f6 dulu untuk memegang kendali!',
    },
  },
  {
    id: 'eg-square',
    title: { en: 'Passed Pawn Race (Rule of the Square)', id: 'Balapan Pion Bebas (Aturan Kotak)' },
    summary: {
      en: 'Push your outside passed pawn cleanly to rank 8 before Black’s king can catch it!',
      id: 'Dorong pion bebas Anda melaju ke baris ke-8 sebelum raja Hitam sempat mengejarnya!',
    },
    goal: 'promote',
    fen: '8/8/8/1k6/7P/8/8/6K1 w - - 0 1',
    playerColor: 'w',
    stockfishSkill: 12,
    targetMoves: 6,
    tip: {
      en: 'Draw a mental square from h4 to h8 to d8 to d4 — Black’s king on b5 is outside the square, so just sprint!',
      id: 'Bayangkan kotak h4–h8–d8–d4 — raja Hitam di b5 berada di luar kotak, jadi langsung dorong pion tanpa ragu!',
    },
  },
  {
    id: 'eg-rook-mate-net',
    title: { en: 'Bishop + Rook Mating Net', id: 'Jaring Skakmat Gajah + Benteng' },
    summary: {
      en: 'Coordinate rook and bishop with your king to trap and checkmate Black’s lone king.',
      id: 'Koordinasikan benteng, gajah, dan raja untuk mengurung dan menskakmat raja Hitam.',
    },
    goal: 'checkmate',
    fen: '6k1/8/5K2/8/2B5/8/8/3R4 w - - 0 1',
    playerColor: 'w',
    stockfishSkill: 10,
    targetMoves: 8,
    tip: {
      en: 'Seal the corner with your king on f6 and bishop on the dark diagonal, then deliver check on the 8th rank!',
      id: 'Kunci sudut dengan raja di f6 dan gajah di diagonal gelap, lalu tutup dengan skak di baris ke-8!',
    },
  },
]

export const CURATED_GAMES: AnnotatedGame[] = [
  {
    id: 'game-opera',
    title: { en: 'Paul Morphy · The Opera Game (1858)', id: 'Paul Morphy · Partai Opera (1858)' },
    level: { en: 'Classic Tactics', id: 'Taktik Klasik' },
    summary: {
      en: 'The most famous teaching game in chess history: rapid development, pins, and a queen sacrifice mate.',
      id: 'Partai belajar paling terkenal sepanjang sejarah: perkembangan cepat, pin, dan skakmat pengorbanan menteri.',
    },
    pgn: SAMPLE_PGN,
  },
  {
    id: 'game-scholars-refuted',
    title: { en: "Refuting Scholar's Mate (Beginner Lesson)", id: 'Menghukum Mat Empat Langkah (Pemula)' },
    level: { en: 'Beginner', id: 'Pemula' },
    summary: {
      en: 'See how calm development crushes an early queen attack and traps White’s pieces.',
      id: 'Lihat bagaimana perkembangan tenang menghancurkan serangan menteri dini.',
    },
    pgn: `[Event "Classroom Showcase · Scholar's Mate Refuted"]
[White "Early Queen"]
[Black "Solid Defense"]
[Result "0-1"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 g6 4. Qf3 Nf6 5. g4 Nd4 6. Qd1 d5 7. exd5 Bxg4 8. f3 Bf5 9. d3 Nxd5 10. c3 Qh4+ 11. Kf1 O-O-O 12. cxd4 exd4 0-1`,
  },
  {
    id: 'game-fried-liver',
    title: { en: 'Italian Two Knights · Fried Liver Lesson', id: 'Pembukaan Italia · Pelajaran Fried Liver' },
    level: { en: 'Club Tactics', id: 'Taktik Klub' },
    summary: {
      en: 'A sharp tactical battle demonstrating why king safety in the center is critical.',
      id: 'Pertarungan taktis tajam yang membuktikan betapa vitalnya keamanan raja di pusat.',
    },
    pgn: `[Event "Classroom Showcase · Fried Liver"]
[White "Attacking White"]
[Black "Counterplay Black"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nce7 9. d4 c6 10. O-O Kd7 11. dxe5 Kc7 12. Rd1 Be6 13. Ne4 1-0`,
  },
  {
    id: 'game-back-rank',
    title: { en: 'Back-Rank Blunder Showcase', id: 'Studi Kasus Blunder Baris Belakang' },
    level: { en: 'Blunder Lab', id: 'Lab Blunder' },
    summary: {
      en: 'A realistic student game packed with instructive tactical turning points to scan in Blunder Lab.',
      id: 'Partai siswa realistis penuh titik balik taktis yang sangat cocok dipindai di Lab Blunder.',
    },
    pgn: `[Event "Classroom Showcase · Back Rank"]
[White "Student A"]
[Black "Student B"]
[Result "1-0"]

1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O Nxc3 12. Rxc3 e5 13. dxe5 Nxe5 14. Nxe5 Qxe5 15. f4 Qe7 16. Qh5 Be6 17. Bd3 g6 18. Qh6 Rfd8 19. f5 Bd5 20. f6 Qf8 21. Qh4 Rd6 22. e4 Be6 23. e5 Rd5 24. Re1 Rad8 25. Bc2 Rd4 26. Qg3 Rg4 27. Qe3 Bd5 28. g3 Qb4 29. Bd1 Re4 30. Qh6 Rxe1+ 31. Kf2 Qf8 32. Qxf8+ Kxf8 33. Kxe1 1-0`,
  },
]
