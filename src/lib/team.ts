// Work file names in src/content/works/, by the numbers used in `projects` below.
export const projectIds: Record<number, string> = {
  1: 'dalton-tokyo',
  2: 'house-exchange',
  3: 'challenge-open-governance',
  4: 'minecraft-cup-2026',
  5: 'minecraft-cup-2025',
  6: 'minecraft-cup-2024',
};

export type Rank = 'Principal' | 'Member' | 'Advisor';

interface TeamProfile {
  rank: Rank;
  name: string;
  projects: number[];
  photo?: string;
  bio?: string;
  linkedin?: string;
}

export const team: TeamProfile[] = [
  { rank: 'Principal', name: 'Taichi Sudoh', projects: [1,2,3,4,5,6] },
  { rank: 'Principal', name: 'Masashi Kuratani', projects: [1,3,5,6] },
  { rank: 'Advisor', name: 'Christian Dimmer', projects: [3], bio: '早稲田大学国際教養学部 准教授' },
  { rank: 'Advisor', name: 'Alejandro Pineda', projects: [3], bio: '慶應義塾大学 空間・環境デザイン工学専修 研究員' },
  { rank: 'Advisor', name: 'Haruna Sakai', projects: [1,4,5,6], bio: 'ドルトン東京学園 教諭' },
  { rank: 'Member', name: 'Masatoshi Irie', projects: [2] },
  { rank: 'Member', name: 'Kotaro Fukutake', projects: [2] },
  { rank: 'Member', name: 'Osuke Tsuji', projects: [2] },
  { rank: 'Member', name: 'Kosei Murakami', projects: [2] },
  { rank: 'Member', name: 'Maho Iwaoka', projects: [2] },
  { rank: 'Member', name: 'Usa Yoshino', projects: [2] },
  { rank: 'Member', name: 'Ryusuke Komi', projects: [2] },
  { rank: 'Member', name: 'Hiroto Ogane', projects: [2] },
  { rank: 'Member', name: 'Leon Ishida', projects: [1,4,5,6] },
  { rank: 'Member', name: 'Fumi Kinoshita', projects: [5,6] },
  { rank: 'Member', name: 'Kaho Goto', projects: [4,5,6] },
  { rank: 'Member', name: 'Kai Taketani', projects: [1,4,5,6] },
  { rank: 'Member', name: 'Yuri Moriya', projects: [1,6] },
  { rank: 'Member', name: 'Shoichiro Araki', projects: [5,6] },
  { rank: 'Member', name: 'Emily Sekiguchi', projects: [5,6] },
  { rank: 'Member', name: 'Toko Takahara', projects: [5,6] },
  { rank: 'Member', name: 'Anne Hasegawa', projects: [4,5,6] },
  { rank: 'Member', name: 'Mao Sugimoto', projects: [3] },
  { rank: 'Member', name: 'Nami Kimura', projects: [3] },
  { rank: 'Member', name: 'Kei Nagai', projects: [3] },
  { rank: 'Member', name: 'Reon Ishida', projects: [4,5] },
  { rank: 'Member', name: 'Shuji Itaya', projects: [4] },
  { rank: 'Member', name: 'Yuto Koike', projects: [4] },
  { rank: 'Member', name: 'Arata Tanaka', projects: [4] },
  { rank: 'Member', name: 'Sara Kashiwaya', projects: [5] },
  { rank: 'Member', name: 'Kanna Sakai', projects: [5] },
  { rank: 'Member', name: 'Momo Moriya', projects: [5] },
];
