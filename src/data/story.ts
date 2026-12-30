// The opening story, tutorial and the tape. All characters are fictional.
// Every line has English and Bahasa Malaysia. The BM text still needs a check by a fluent speaker.
// Placeholders: {name} player, {party} party name, {town} home town, {place} street of the flooded drain,
// {dad} the father ("Father" in English, "Ayah" in BM), {gg} the great-grandfather, {rival} the rival, {rparty} the rival's party,
// {child} "son" or "daughter" (BM: "anakku" for both), {state} the home state.

export type Lang = 'en' | 'ms';
export type Text = Record<Lang, string>;
export type Speaker = 'dad' | 'rival';

export type Art = 'graduation' | 'office' | 'home' | 'tape';

/** A reply the player can give in a scene. The reply is answered by `who`. */
export interface StoryChoice {
  text: Text;
  reply?: Text;
}

export interface Scene {
  id: string;
  art: Art;
  kicker: Text;
  text: Text;
  /** A character speaking in a bubble. */
  say?: { who: Speaker; text: Text };
  /** An extra line about the great-grandfather. */
  historyText?: Text;
  /** Ask the player to name the rival in this scene, after the narration: "His name is [ ]". */
  nameRival?: boolean;
  /** The player must pick one before moving on. The choice is remembered. */
  choices?: { who: Speaker; options: StoryChoice[] };
  /** A Berita alert shown after the choice. */
  news?: Text;
  dyk?: Text;
  next?: Text;
}

/** The opening: three short scenes, skippable. */
export const OPENING: Scene[] = [
  {
    id: 'convo',
    art: 'graduation',
    kicker: { en: 'Convocation day, 2027', ms: 'Hari konvokesyen, 2027' },
    text: {
      en: '{name}, fresh graduate. The robe is still warm when {dad} finds you in the crowd.',
      ms: '{name}, graduan baharu. Jubah masih belum sempat ditanggalkan apabila {dad} mencari kamu dalam kalangan orang ramai.',
    },
    say: {
      who: 'dad',
      text: {
        en: 'Congrats, my {child}! Now that you\'ve graduated in political science, I think you are ready to start your career in politics. There is a vacancy for a local branch leader in {town}, {state}. I think you are more than suitable to take up this major responsibility. Are you ready for your first job?',
        ms: 'Tahniah, {child}! Sekarang kamu dah tamat pengajian dalam sains politik, Ayah rasa kamu dah sedia untuk mulakan kerjaya dalam politik. Ada kekosongan jawatan ketua cawangan di {town}, {state}. Ayah rasa kamu lebih daripada layak untuk memikul tanggungjawab besar ini. Kamu dah sedia untuk kerja pertama kamu?',
      },
    },
    choices: {
      who: 'dad',
      options: [
        {
          text: { en: 'What a timing! I\'m more than ready!', ms: 'Tepat pada masanya! Saya lebih daripada sedia!' },
          reply: { en: 'Good! That\'s the spirit!', ms: 'Bagus! Itulah semangatnya!' },
        },
        {
          text: { en: 'Not really... I don\'t think I have what it takes...', ms: 'Tak juga... Saya rasa saya tak mampu...' },
          reply: {
            en: 'Don\'t worry, {name}. I was in your shoes before I was a party leader. We all start somewhere. I\'ll guide you.',
            ms: 'Jangan risau, {name}. Ayah pun pernah berada di tempat kamu sebelum jadi ketua parti. Semua orang bermula dari bawah. Ayah akan bimbing kamu.',
          },
        },
      ],
    },
  },
  {
    id: 'office',
    art: 'office',
    kicker: { en: 'The branch office, {town}', ms: 'Pejabat cawangan, {town}' },
    text: {
      en: 'You see someone waiting at the branch office. He looks familiar. You remember him from university: you defeated him in the 2026 student council election by a narrow margin.',
      ms: 'Kamu nampak seseorang sedang menunggu di pejabat cawangan. Wajahnya seperti pernah dilihat. Kamu teringat dia dari universiti: kamu mengalahkannya dalam pilihan raya majlis pelajar 2026 dengan majoriti tipis.',
    },
    say: {
      who: 'rival',
      text: {
        en: 'You once beat me fair and square with votes, but now you are relying on your father to get you a position as branch leader? Tch, I didn\'t know you would rely on nepotism. Look at how low you\'ve stooped.',
        ms: 'Dulu kamu kalahkan aku secara adil dengan undi, tapi sekarang kamu harapkan ayah kamu untuk dapatkan jawatan ketua cawangan? Ceh, aku tak sangka kamu akan bergantung pada nepotisme. Tengoklah betapa rendahnya kamu sekarang.',
      },
    },
    nameRival: true,
    choices: {
      who: 'rival',
      options: [
        {
          text: {
            en: 'My father trusts me with the qualities and capabilities I\'ve shown! We don\'t need to be rivals, we can join forces and contribute to the society, together!',
            ms: 'Ayah saya percayakan saya kerana sifat dan kebolehan yang saya dah tunjukkan! Kita tak perlu jadi lawan, kita boleh bergabung tenaga dan menyumbang kepada masyarakat, bersama-sama!',
          },
          reply: {
            en: 'Tch, it\'s fine, I bet you\'ll be a corrupt leader someday... I\'ll take the seat away from you fair and square in the future. Just you wait!',
            ms: 'Ceh, tak apalah, aku yakin satu hari nanti kamu akan jadi pemimpin yang korup... Aku akan rampas kerusi tu daripada kamu secara adil nanti. Tunggulah!',
          },
        },
        {
          text: {
            en: 'You weren\'t qualified enough to begin with. I would still be chosen to be the branch leader even if my father wasn\'t in the party!',
            ms: 'Kamu memang tak cukup layak dari awal lagi. Saya tetap akan dipilih jadi ketua cawangan walaupun ayah saya bukan ahli parti!',
          },
          reply: {
            en: 'Heh, I bet the people will suffer under your leadership. Just wait, everyone will know I was right all along!',
            ms: 'Heh, aku yakin rakyat akan menderita di bawah kepimpinan kamu. Tunggulah, semua orang akan tahu aku yang betul selama ini!',
          },
        },
      ],
    },
    news: {
      en: '{rival} has joined {rparty}, and says he will take {town} from you the proper way.',
      ms: '{rival} telah menyertai {rparty}, dan berkata dia akan ambil {town} daripada kamu dengan cara yang betul.',
    },
  },
  {
    id: 'home',
    art: 'home',
    kicker: { en: 'Home, that night', ms: 'Di rumah, malam itu' },
    text: {
      en: '{dad} brings out an old tape recorder, and a photograph you have seen all your life.',
      ms: '{dad} mengeluarkan perakam pita lama, dan satu gambar yang kamu lihat sepanjang hidup kamu.',
    },
    historyText: {
      en: 'Your great-grandfather, {gg}, sat in the talks that formed Malaysia in 1962 and 1963.',
      ms: 'Moyang kamu, {gg}, terlibat dalam rundingan pembentukan Malaysia pada 1962 dan 1963.',
    },
    say: {
      who: 'dad',
      text: {
        en: 'My grandfather recorded this the night Malaysia was born.',
        ms: 'Datuk {dad} rakam ni pada malam Malaysia lahir.',
      },
    },
    dyk: {
      en: 'In 1962 the Cobbold Commission asked the people of Sabah and Sarawak about joining Malaysia. An Inter-Governmental Committee then worked out the terms, and Malaysia was formed on 16 September 1963.',
      ms: 'Pada 1962, Suruhanjaya Cobbold mendapatkan pandangan rakyat Sabah dan Sarawak tentang penyertaan Malaysia. Jawatankuasa Antara Kerajaan kemudian menyelaraskan termanya, dan Malaysia dibentuk pada 16 September 1963.',
    },
    next: { en: 'Play the tape', ms: 'Pasang pita' },
  },
];

/** What the tutorial points at. */
export type TutorialTarget = { complaint: 'drain' | 'pothole' | 'rubbish'; method?: 'gotong' | 'contractor' } | { dock: 'aduan' };

export interface TutorialStep {
  /** Shown to the player as "Step n of 3". */
  n: number;
  line: Text;
  how: Text;
  target: TutorialTarget;
}

export const TUTORIAL: TutorialStep[] = [
  {
    n: 1,
    line: { en: 'Water doesn\'t care who your father is.', ms: 'Air tak kisah ayah kamu siapa.' },
    how: { en: 'Tap the blocked drain on the map and choose the gotong-royong.', ms: 'Ketik longkang tersumbat pada peta dan pilih gotong-royong.' },
    target: { complaint: 'drain', method: 'gotong' },
  },
  {
    n: 2,
    line: { en: 'Know what needs more than your own two hands.', ms: 'Kena tahu bila dua tangan tak cukup.' },
    how: { en: 'Now the pothole. Residents can\'t fix that safely, so hire a contractor.', ms: 'Sekarang lubang jalan. Penduduk tak boleh baiki dengan selamat, jadi upah kontraktor.' },
    target: { complaint: 'pothole', method: 'contractor' },
  },
  {
    n: 3,
    line: { en: 'Listen before you talk.', ms: 'Dengar dulu sebelum cakap.' },
    how: { en: 'Open Aduan to read what residents have told the branch.', ms: 'Buka Aduan untuk baca apa yang penduduk beritahu cawangan.' },
    target: { dock: 'aduan' },
  },
  {
    n: 3,
    line: { en: 'Each one is a neighbour, waiting.', ms: 'Setiap satu ialah jiran yang sedang menunggu.' },
    how: { en: 'Choose how to handle the rubbish. Any way you like.', ms: 'Pilih cara untuk uruskan sampah itu. Ikut kamu.' },
    target: { complaint: 'rubbish' },
  },
];

/** "One thing at a time" when the player taps something else during the tutorial. */
export const TUTORIAL_WAIT: Text = { en: 'One thing at a time. Listen to {dad} for now.', ms: 'Satu-satu. Dengar {dad} dulu.' };

export type VisionId = 'family' | 'home' | 'future' | 'trust' | 'union';

/**
 * The speech, recorded on the night of 16 September 1963. Lines tied to a goal light up when
 * it is fulfilled.
 */
export const SPEECH: { text: Text; goal?: VisionId }[][] = [
  [{ text: { en: 'Today we became Malaysia. The drums have stopped, and I am thinking about tomorrow.', ms: 'Hari ini kita menjadi Malaysia. Paluan gendang sudah berhenti, dan saya memikirkan hari esok.' } }],
  [{ text: { en: 'A nation is not finished when its flag goes up. It is finished slowly, by people who may never be thanked.', ms: 'Sebuah negara tidak siap apabila benderanya dinaikkan. Ia disiapkan perlahan-lahan, oleh orang yang mungkin tidak pernah menerima ucapan terima kasih.' } }],
  [
    { goal: 'family', text: { en: 'Build a country with no one too poor, or too old, to matter.', ms: 'Binalah negara yang tiada sesiapa terlalu miskin, atau terlalu tua, untuk dihargai.' } },
    { goal: 'home', text: { en: 'When the rain comes, let our people sleep.', ms: 'Apabila hujan turun, biarlah rakyat kita tidur lena.' } },
    { goal: 'future', text: { en: 'Our children should not have to leave to rise.', ms: 'Anak-anak kita tidak perlu merantau untuk berjaya.' } },
    { goal: 'trust', text: { en: 'No one should have to pay a bribe to be served.', ms: 'Tiada sesiapa patut membayar rasuah untuk mendapat layanan.' } },
    { goal: 'union', text: { en: 'Do not let Sabah and Sarawak become the far side of us.', ms: 'Jangan biarkan Sabah dan Sarawak menjadi pelengkap di hujung negara.' } },
  ],
  [{ text: { en: 'I may not see that morning. You, listening, whoever you are: will you?', ms: 'Saya mungkin tidak sempat melihat pagi itu. Kamu yang sedang mendengar, siapa pun kamu: adakah kamu akan melihatnya?' } }],
];

/** Dad coughs once during the tape. No one mentions it. */
export const COUGH = { page: 1, text: { en: '(A cough.)', ms: '(Batuk sekali.)' } };

/** The page after the speech: the five hopes. */
export const TAPE = {
  hopes: {
    kicker: { en: 'Vision 2050', ms: 'Wawasan 2050' },
    text: {
      en: 'He never gave this speech in public. His five hopes are now your goals for 2050. Each line on the tape lights up when you fulfil it.',
      ms: 'Dia tidak pernah menyampaikan ucapan ini di khalayak ramai. Lima harapannya kini menjadi matlamat kamu untuk 2050. Setiap baris pada pita akan menyala apabila kamu mencapainya.',
    },
    say: [
      {
        who: 'dad' as Speaker,
        text: { en: 'The seat isn\'t yours. You\'re only looking after it for them.', ms: 'Kerusi tu bukan milik kamu. Kamu cuma jaga untuk mereka.' },
      },
      {
        who: 'dad' as Speaker,
        text: { en: 'One day I want to see you lead this country. Start with one drain.', ms: 'Satu hari nanti {dad} nak tengok kamu pimpin negara. Mula dengan satu longkang.' },
      },
    ],
  },
};

/** Later pieces of the tape, one per chapter. Their text arrives with each chapter. */
export const TAPE_FRAGMENTS: { chapter: number; unlockLevel: number; title: Text; dyk?: Text }[] = [
  {
    chapter: 1, unlockLevel: 3, title: { en: '1965: the union is tested', ms: '1965: kesatuan diuji' },
    dyk: {
      en: 'On 9 August 1965, Singapore left Malaysia and became an independent country.',
      ms: 'Pada 9 Ogos 1965, Singapura berpisah daripada Malaysia dan menjadi sebuah negara merdeka.',
    },
  },
  { chapter: 2, unlockLevel: 4, title: { en: 'A friend walks away', ms: 'Seorang sahabat pergi' } },
  { chapter: 3, unlockLevel: 7, title: { en: 'The deal he refused', ms: 'Tawaran yang ditolaknya' } },
  { chapter: 4, unlockLevel: 10, title: { en: 'His last message', ms: 'Pesanan terakhirnya' } },
];

export type CoachId = 'start' | 'firstReport' | 'firstOutside' | 'firstWorse' | 'firstVision' | 'struggle' | 'shortcut';

/** Dad's short lines during play: two at most, always skippable. */
export const COACH: Record<Exclude<CoachId, 'struggle'>, { who: Speaker; lines: Text[] }> = {
  start: {
    who: 'dad',
    lines: [
      { en: 'Finish the goals on the left and the party will make you its candidate.', ms: 'Siapkan matlamat di sebelah kiri dan parti akan jadikan kamu calonnya.' },
      { en: 'The clock is running now. Pause whenever you need to think.', ms: 'Masa sedang berjalan. Berhenti sekejap bila perlu berfikir.' },
    ],
  },
  firstReport: {
    who: 'dad',
    lines: [
      { en: 'Every three months, read this. Each line is one reason a number moved.', ms: 'Setiap tiga bulan, baca ini. Setiap baris ialah satu sebab nombor itu berubah.' },
    ],
  },
  firstOutside: {
    who: 'dad',
    lines: [{ en: 'That one isn\'t ours to fix. Push the people whose job it is.', ms: 'Yang itu bukan kerja kita. Desak pihak yang bertanggungjawab.' }],
  },
  firstWorse: {
    who: 'dad',
    lines: [{ en: 'Leave a problem long enough and it grows.', ms: 'Biarkan masalah lama-lama, nanti ia membesar.' }],
  },
  firstVision: {
    who: 'dad',
    lines: [
      { en: 'Each hope gets a score out of 100. Hold one at 80 for a year and its line lights up.', ms: 'Setiap harapan ada skor daripada 100. Kekalkan pada 80 selama setahun dan barisnya akan menyala.' },
      { en: 'Most of them can\'t be measured from a branch office. They unlock as you rise.', ms: 'Kebanyakannya tak boleh diukur dari pejabat cawangan. Ia dibuka apabila kamu naik.' },
    ],
  },
  // Used from Level 2, when shortcuts are first offered.
  shortcut: {
    who: 'dad',
    lines: [{ en: 'Your great-grandfather was offered that too.', ms: '{gg} pun pernah ditawarkan benda yang sama.' }],
  },
};

/** When things go badly, Dad tells a story of a time the great-grandfather failed too. */
export const STRUGGLES: Text[][] = [
  [
    { en: 'In 1959 your great-grandfather lost an election by 212 votes.', ms: 'Tahun 1959, {gg} kalah pilihan raya dengan 212 undi.' },
    { en: 'The next morning he was back, fixing the village hall roof.', ms: 'Esok paginya dia sudah kembali, membaiki bumbung balai raya.' },
  ],
  [
    { en: 'In the 1971 floods his own house went under.', ms: 'Semasa banjir 1971, rumahnya sendiri tenggelam.' },
    { en: 'He spent that week at the relief centre, handing out rice.', ms: 'Minggu itu dia habiskan di pusat pemindahan, mengagihkan beras.' },
  ],
  [
    { en: 'He once wrote forty letters asking for one bridge.', ms: 'Dia pernah tulis empat puluh surat untuk minta sebuah jambatan.' },
    { en: 'It was built in the fourth year. Slow is not the same as never.', ms: 'Jambatan itu siap pada tahun keempat. Lambat tak sama dengan tak jadi.' },
  ],
];

/** The rival, grudgingly, when the player becomes the ADUN. */
export const RIVAL_LEVEL_UP: Text = { en: 'Fine. Maybe it isn\'t only your father.', ms: 'Baiklah. Mungkin bukan sebab ayah kamu saja.' };

export const UI_TEXT = {
  next: { en: 'Next', ms: 'Seterusnya' },
  skip: { en: 'Skip', ms: 'Langkau' },
  skipTutorial: { en: 'Skip tutorial', ms: 'Langkau tutorial' },
  rivalName: { en: 'His name is...', ms: 'Namanya ialah...' },
  begin: { en: 'Begin', ms: 'Mula' },
  close: { en: 'Close', ms: 'Tutup' },
  step: { en: 'Step {n} of 3', ms: 'Langkah {n} daripada 3' },
  dyk: { en: 'Did you know?', ms: 'Tahukah anda?' },
  berita: { en: 'Berita', ms: 'Berita' },
} satisfies Record<string, Text>;

export const CREDITS = [
  'Tok Harun, Soon Huat, Siva, Renggi and Jaimin are fictional great-grandfathers. Their speeches and tapes were written for this game. The fathers, the rivals and every other character are fictional. Names are placeholders until checked with each community.',
  'Real leaders and events appear only as historical background. The game gives them no invented words or actions.',
  'All parties are fictional. PPK is fully fictional and tied to no community.',
];

/** Fill in names, family terms, parties and places. */
export function fillStory(text: string, v: { name: string; party: string; town: string; place: string; dad: string; gg: string; rival: string; rparty: string; child: string; state: string }) {
  return text
    .replaceAll('{name}', v.name).replaceAll('{party}', v.party).replaceAll('{town}', v.town).replaceAll('{place}', v.place)
    .replaceAll('{dad}', v.dad).replaceAll('{gg}', v.gg).replaceAll('{rival}', v.rival).replaceAll('{rparty}', v.rparty)
    .replaceAll('{child}', v.child).replaceAll('{state}', v.state);
}
