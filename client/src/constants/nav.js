/** mobile: false → shown in the ☰ menu on phones instead of the bottom bar (keeps it to 5 items). */
export const NAV_ITEMS = [
  { to: '/', label: 'Report', icon: 'home', end: true },
  { to: '/calendar', label: 'Calendar', icon: 'calendar' },
  { to: '/autopays', label: 'Autopays', icon: 'repeat' },
  { to: '/analysis', label: 'Analysis', icon: 'chart' },
  { to: '/categories', label: 'Categories', icon: 'tag', mobile: false },
  { to: '/payments', label: 'Payment Methods', icon: 'card', mobile: false },
  { to: '/profile', label: 'Profile', icon: 'user' },
];
