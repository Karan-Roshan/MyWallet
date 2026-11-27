import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import IconSvg from './IconSvg';
import { faSackDollar, faEllipsis } from '@fortawesome/free-solid-svg-icons';
import { FA } from '../../constants/categoryIcons';

/**
 * Icon for a category: Font Awesome for built-in ones (`fa`); for custom ones either an icon picked from a
 * free icon site (`iconify`, e.g. "mdi:dog") or an emoji (`icon`).
 * Pass `category={null}` for unknown categories (falls back to "Other").
 */
export default function CategoryIcon({ category, income }) {
  if (income) return <FontAwesomeIcon icon={faSackDollar} fixedWidth style={{ color: 'var(--green)' }} />;
  if (category?.fa && FA[category.fa]) return <FontAwesomeIcon icon={FA[category.fa]} fixedWidth style={{ color: category.color }} />;
  if (category?.iconify) return <IconSvg name={category.iconify} svg={category.svg} color={category.color} />;
  if (category?.icon) return <span>{category.icon}</span>;
  return <FontAwesomeIcon icon={faEllipsis} fixedWidth style={{ color: '#64748b' }} />;
}
