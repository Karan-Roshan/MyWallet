/**
 * mobile: false → shown in the ☰ menu on phones instead of the bottom bar (keeps it short).
 * inMenu: false → left out of the ☰ menu, because the phone's bottom bar already has it.
 */
export const NAV_ITEMS = [
  { to: '/', label: 'Report', icon: 'home', end: true, inMenu: false },
  { to: '/calendar', label: 'Calendar', icon: 'calendar', inMenu: false },
  { to: '/autopays', label: 'Autopays', icon: 'repeat', inMenu: false },
  { to: '/analysis', label: 'Analysis', icon: 'chart', inMenu: false },
  { to: '/categories', label: 'Categories', icon: 'tag', mobile: false },
  { to: '/payments', label: 'Payment Methods', icon: 'card', mobile: false },
  { to: '/profile', label: 'Profile', icon: 'user', mobile: false },
];
