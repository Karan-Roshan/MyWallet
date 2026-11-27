import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import IconSvg from './IconSvg';
import { FA } from '../../constants/categoryIcons';
import { AUTOPAY_STYLE } from '../../constants/autopays';
import { useData } from '../../context/DataContext';

/**
 * Resolve an autopay's look: its own icon/colour if chosen, otherwise its category's
 * (the same categories as the Categories page), otherwise the legacy autopay style.
 */
export function useAutopayLook(autopay) {
  const { categories } = useData();
  const cat = categories.find((c) => c.name === autopay?.category);
  const legacy = AUTOPAY_STYLE[autopay?.category] || AUTOPAY_STYLE.Other;
  const color = autopay?.color || cat?.color || legacy.color;
  if (autopay?.iconify) return { color, iconify: autopay.iconify, svg: autopay.svg };
  if (autopay?.fa && FA[autopay.fa]) return { color, fa: autopay.fa };
  if (cat?.iconify) return { color, iconify: cat.iconify, svg: cat.svg };
  if (cat?.fa && FA[cat.fa]) return { color, fa: cat.fa };
  if (cat?.icon) return { color, emoji: cat.icon };
  return { color, fa: legacy.fa };
}

export default function AutopayIcon({ autopay }) {
  const look = useAutopayLook(autopay);
  if (look.iconify) return <IconSvg name={look.iconify} svg={look.svg} color={look.color} />;
  if (look.emoji) return <span>{look.emoji}</span>;
  return <FontAwesomeIcon icon={FA[look.fa]} fixedWidth style={{ color: look.color }} />;
}

/** Rounded tinted tile around an autopay icon. */
export function AutopayIconTile({ autopay, size = 40 }) {
  const { color } = useAutopayLook(autopay);
  return (
    <span className="ap-icon" style={{ '--c': color, width: size, height: size }}>
      <AutopayIcon autopay={autopay} />
    </span>
  );
}
