// The opening story, tutorial and Tok Harun's tape. All characters are fictional.
// Every line has English and Bahasa Malaysia. The BM text still needs a check by a fluent speaker.
// Placeholders: {name} player, {party} party name, {town} home town, {place} street of the flooded drain.

export type Lang = 'en' | 'ms';
export type Text = Record<Lang, string>;
export type Speaker = 'maksom' | 'aina' | 'zul' | 'senang';

export const CHARACTERS: Record<Speaker | 'harun', { name: string; role: Text }> = {
  harun: { name: 'Tok Harun', role: { en: 'Your great-grandfather', ms: 'Moyang kamu' } },
  maksom: { name: 'Mak Som', role: { en: 'Branch elder', ms: 'Orang lama cawangan' } },
  aina: { name: 'Aina', role: { en: 'Branch volunteer', ms: 'Sukarelawan cawangan' } },
  zul: { name: 'Zul', role: { en: 'Branch member', ms: 'Ahli cawangan' } },
  senang: { name: 'Encik Senang', role: { en: 'Fixer', ms: 'Orang tengah' } },
};

export type Art = 'photo' | 'graduation' | 'office' | 'flood' | 'tape';

export interface Scene {
  art: Art;
  kicker: Text;
  text: Text;
  /** A message on the player's phone. */
  message?: { from: Speaker; text: Text };
  /** A character speaking in a bubble. */
  say?: { who: Speaker; text: Text };
  dyk?: Text;
  next?: Text;
}

/** The opening: under 2 minutes, skippable. */
export const OPENING: Scene[] = [
  {
    art: 'photo',
    kicker: { en: 'London, February 1956', ms: 'London, Februari 1956' },
    text: {
      en: 'A delegation from Malaya went to London to negotiate independence. In the back row stood a young aide named Harun. Your great-grandfather.',
      ms: 'Satu delegasi dari Tanah Melayu pergi ke London untuk merundingkan kemerdekaan. Di barisan belakang berdiri seorang pembantu muda bernama Harun. Moyang kamu.',
    },
    dyk: {
      en: 'The London Agreement, signed on 8 February 1956, set a date: Malaya would be independent by 31 August 1957 if possible. Merdeka was declared on that day.',
      ms: 'Perjanjian London yang ditandatangani pada 8 Februari 1956 menetapkan tarikh: Tanah Melayu akan merdeka menjelang 31 Ogos 1957 jika boleh. Kemerdekaan diisytiharkan pada hari itu.',
    },
  },
  {
    art: 'graduation',
    kicker: { en: 'Convocation day, 2027', ms: 'Hari konvokesyen, 2027' },
    text: {
      en: '{name}, fresh graduate. The family photo has only just been taken when your phone buzzes.',
      ms: '{name}, graduan baharu. Gambar keluarga baru sahaja diambil apabila telefon kamu berbunyi.',
    },
    message: {
      from: 'maksom',
      text: {
        en: 'Pak Hamid passed away this morning. Before he went, he asked that you lead the {party} branch in {town}. Come home.',
        ms: 'Pak Hamid meninggal dunia pagi tadi. Sebelum pergi, dia minta kamu pimpin cawangan {party} di {town}. Baliklah.',
      },
    },
  },
  {
    art: 'office',
    kicker: { en: 'The branch office, {town}', ms: 'Pejabat cawangan, {town}' },
    text: { en: 'Not everyone is pleased to see you.', ms: 'Bukan semua orang gembira melihat kamu.' },
    say: {
      who: 'zul',
      text: { en: 'You\'re only here because of your great-grandfather.', ms: 'Kamu dapat tempat ini pun sebab moyang kamu.' },
    },
  },
  {
    art: 'flood',
    kicker: { en: 'That evening', ms: 'Petang itu' },
    text: {
      en: 'A flash flood. Water spills over the road at {place}, where the drain is blocked.',
      ms: 'Banjir kilat. Air melimpah ke jalan di {place}, tempat longkang tersumbat.',
    },
    say: { who: 'maksom', text: { en: 'Talk later. Take this shovel.', ms: 'Cakap kemudian. Ambil penyodok ni.' } },
    next: { en: 'Take the shovel', ms: 'Ambil penyodok' },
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
    line: { en: 'Water goes where you let it.', ms: 'Air pergi ke mana kita bagi dia pergi.' },
    how: { en: 'Tap the blocked drain on the map and choose the gotong-royong.', ms: 'Ketik longkang tersumbat pada peta dan pilih gotong-royong.' },
    target: { complaint: 'drain', method: 'gotong' },
  },
  {
    n: 2,
    line: { en: 'You can\'t do everything with two hands.', ms: 'Dua tangan tak boleh buat semua.' },
    how: { en: 'Now the pothole. Residents can\'t fix that safely, so hire a contractor.', ms: 'Sekarang lubang jalan. Penduduk tak boleh baiki dengan selamat, jadi upah kontraktor.' },
    target: { complaint: 'pothole', method: 'contractor' },
  },
  {
    n: 3,
    line: { en: 'Now listen. That\'s the harder job.', ms: 'Sekarang dengar. Itu kerja yang lagi susah.' },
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
export const TUTORIAL_WAIT: Text = { en: 'One thing at a time. Follow Mak Som for now.', ms: 'Satu-satu. Ikut Mak Som dulu.' };

export type VisionId = 'family' | 'home' | 'future' | 'trust' | 'union';

/** Tok Harun's speech, recorded on 16 September 1963. Lines tied to a goal light up when it is fulfilled. */
export const SPEECH: { text: Text; goal?: VisionId }[][] = [
  [{ text: { en: 'Today we became Malaysia. The drums have stopped, and I am thinking about tomorrow.', ms: 'Hari ini kita menjadi Malaysia. Paluan gendang sudah berhenti, dan saya memikirkan hari esok.' } }],
  [{ text: { en: 'A nation is not finished when its flag goes up. It is finished slowly, by people who may never be thanked.', ms: 'Sebuah negara tidak siap apabila benderanya dinaikkan. Ia disiapkan perlahan-lahan, oleh orang yang mungkin tidak pernah menerima ucapan terima kasih.' } }],
  [
    { goal: 'family', text: { en: 'Build a country with no one too poor, or too old, to matter.', ms: 'Binalah negara yang tiada sesiapa terlalu miskin, atau terlalu tua, untuk dihargai.' } },
    { goal: 'home', text: { en: 'When the rain comes, let our people sleep.', ms: 'Apabila hujan turun, biarlah rakyat kita tidur lena.' } },
    { goal: 'future', text: { en: 'Our children should not have to leave to rise.', ms: 'Anak-anak kita tidak perlu merantau untuk berjaya.' } },
    { goal: 'trust', text: { en: 'No one should have to pay a bribe to be served.', ms: 'Tiada sesiapa patut membayar rasuah untuk mendapat layanan.' } },
    { goal: 'union', text: { en: 'And remember: Sabah and Sarawak are not the far side of us.', ms: 'Dan ingatlah: Sabah dan Sarawak bukan pelengkap di hujung negara.' } },
  ],
  [{ text: { en: 'I may not see that morning. You, listening, whoever you are: will you?', ms: 'Saya mungkin tidak sempat melihat pagi itu. Kamu yang sedang mendengar, siapa pun kamu: adakah kamu akan melihatnya?' } }],
];

/** Pages around the speech. The speech itself is one page per paragraph. */
export const TAPE = {
  intro: {
    kicker: { en: 'That night', ms: 'Malam itu' },
    text: { en: 'The drain is clear. Mak Som brings out an old tape recorder.', ms: 'Longkang sudah bersih. Mak Som mengeluarkan perakam pita lama.' },
    say: {
      who: 'maksom' as Speaker,
      text: {
        en: 'I heard him speak when I was a little girl. My father kept this tape for you.',
        ms: 'Mak Som dengar dia bercakap masa kecil dulu. Ayah Mak Som simpan pita ni untuk kamu.',
      },
    },
    dyk: {
      en: 'On 16 September 1963, Malaya, Sabah, Sarawak and Singapore joined to form Malaysia. 16 September is Malaysia Day.',
      ms: 'Pada 16 September 1963, Tanah Melayu, Sabah, Sarawak dan Singapura bergabung membentuk Malaysia. 16 September ialah Hari Malaysia.',
    },
  },
  label: { en: 'Tok Harun · 16 September 1963', ms: 'Tok Harun · 16 September 1963' },
  hopes: {
    kicker: { en: 'Vision 2050', ms: 'Wawasan 2050' },
    text: {
      en: 'He never gave this speech in public. His five hopes are now your goals for 2050. Each line on the tape lights up when you fulfil it.',
      ms: 'Dia tidak pernah menyampaikan ucapan ini di khalayak ramai. Lima harapannya kini menjadi matlamat kamu untuk 2050. Setiap baris pada pita akan menyala apabila kamu mencapainya.',
    },
    say: { who: 'maksom' as Speaker, text: { en: 'Start with the drains. Then the town. Then the rest.', ms: 'Mulakan dengan longkang. Kemudian bandar. Kemudian yang lain.' } },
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

/** Short lines during play: two at most, always skippable. */
export const COACH: Record<Exclude<CoachId, 'struggle'>, { who: Speaker; lines: Text[] }> = {
  start: {
    who: 'maksom',
    lines: [
      { en: 'Finish the goals on the left and the party will make you its candidate.', ms: 'Siapkan matlamat di sebelah kiri dan parti akan jadikan kamu calonnya.' },
      { en: 'The clock is running now. Pause whenever you need to think.', ms: 'Masa sedang berjalan. Berhenti sekejap bila perlu berfikir.' },
    ],
  },
  firstReport: {
    who: 'aina',
    lines: [
      { en: 'Every three months I write this up. Each line is one reason a number moved.', ms: 'Setiap tiga bulan saya sediakan laporan ni. Setiap baris ialah satu sebab nombor itu berubah.' },
    ],
  },
  firstOutside: {
    who: 'maksom',
    lines: [{ en: 'That one isn\'t ours to fix. Push the people whose job it is.', ms: 'Yang itu bukan kerja kita. Desak pihak yang bertanggungjawab.' }],
  },
  firstWorse: {
    who: 'maksom',
    lines: [{ en: 'Leave a problem long enough and it grows.', ms: 'Biarkan masalah lama-lama, nanti ia membesar.' }],
  },
  firstVision: {
    who: 'aina',
    lines: [
      { en: 'Each hope gets a score out of 100. Hold one at 80 for a year and its line lights up.', ms: 'Setiap harapan ada skor daripada 100. Kekalkan pada 80 selama setahun dan barisnya akan menyala.' },
      { en: 'Most of them can\'t be measured from a branch office. They unlock as you rise.', ms: 'Kebanyakannya tak boleh diukur dari pejabat cawangan. Ia dibuka apabila kamu naik.' },
    ],
  },
  // Used from Level 2, when Encik Senang starts offering shortcuts.
  shortcut: {
    who: 'maksom',
    lines: [{ en: 'Your great-grandfather was offered that too.', ms: 'Moyang kamu pun pernah ditawarkan benda yang sama.' }],
  },
};

/** When things go badly, Mak Som tells a piece of Tok Harun's story in which he struggled too. */
export const STRUGGLES: Text[][] = [
  [
    { en: 'In 1959 your great-grandfather lost an election by 212 votes.', ms: 'Tahun 1959, moyang kamu kalah pilihan raya dengan 212 undi.' },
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

/** Zul, grudgingly, when the player becomes the ADUN. */
export const ZUL_LEVEL_UP: Text = { en: 'Fine. Maybe it isn\'t only your great-grandfather.', ms: 'Baiklah. Mungkin bukan sebab moyang kamu saja.' };

export const UI_TEXT = {
  next: { en: 'Next', ms: 'Seterusnya' },
  skip: { en: 'Skip', ms: 'Langkau' },
  skipTutorial: { en: 'Skip tutorial', ms: 'Langkau tutorial' },
  begin: { en: 'Begin', ms: 'Mula' },
  close: { en: 'Close', ms: 'Tutup' },
  step: { en: 'Step {n} of 3', ms: 'Langkah {n} daripada 3' },
  dyk: { en: 'Did you know?', ms: 'Tahukah anda?' },
  newMessage: { en: 'New message', ms: 'Mesej baharu' },
} satisfies Record<string, Text>;

export const CREDITS = [
  'Tok Harun, Mak Som, Aina, Zul, Encik Senang and Pak Hamid are fictional. Tok Harun did not exist, and his speech and tape were written for this game.',
  'Real leaders and events appear only as historical background. The game gives them no invented words or actions.',
  'All parties are fictional parodies. PPK is fully fictional.',
];

/** Fill in the player's name, party and places. */
export function fillStory(text: string, v: { name: string; party: string; town: string; place: string }) {
  return text.replaceAll('{name}', v.name).replaceAll('{party}', v.party).replaceAll('{town}', v.town).replaceAll('{place}', v.place);
}
