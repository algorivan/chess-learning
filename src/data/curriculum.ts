import type { BiText, MicroLesson } from '../core/types'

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

export const SAMPLE_PGN = `[Event "Classroom Demo · Opera-Style Tactics"]
[White "Student White"]
[Black "Student Black"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`
