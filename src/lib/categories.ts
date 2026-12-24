// The classes every work belongs to, in the order they are listed on the All Works page.
export const CATEGORIES = ['Campus', 'Civic', 'National'] as const;

// `ja` is the word from the team's tagline. `picture` is behind the name on the All Works page and
// should be fairly dark; `hero` is shown on the home page, where nothing is written over it.
export const CATEGORY_INFO = {
  Campus: { ja: '学校', picture: '/media/dalton-tokyo-06.webp', hero: '/media/campus.webp' },
  Civic: { ja: '地域', picture: '/media/minecraft-cup-2026/poster.jpg', hero: '/media/minecraft-cup-2026/gallery/05.webp' },
  National: { ja: '日本', picture: '/media/minecraft-cup-2025/gallery/01.webp', hero: '/media/minecraft-cup-2024/gallery/01.webp' },
} as const;
