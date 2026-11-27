import Modal from '../common/Modal';
import CategoryForm from './CategoryForm';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

/** Edit a category's name, icon and colour. */
export default function EditCategoryModal({ category, onClose }) {
  const { categories, updateCategory } = useData();
  const toast = useToast();

  const save = (values) => {
    if (categories.some((c) => c.id !== category.id && c.name.toLowerCase() === values.name.toLowerCase())) {
      return `You already have a category called “${values.name}”.`;
    }
    updateCategory(category.id, values);
    toast(`Category “${values.name}” updated`);
    onClose();
    return null;
  };

  return (
    <Modal title="Edit Category" onClose={onClose}>
      <CategoryForm initial={category} submitLabel="Save changes" onSubmit={save} onCancel={onClose} />
    </Modal>
  );
}
