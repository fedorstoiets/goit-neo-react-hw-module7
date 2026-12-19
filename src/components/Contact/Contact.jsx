import { useDispatch, useSelector } from 'react-redux';
import { deleteContact } from '../../redux/contactsOps.js';
import { selectLoading } from '../../redux/contactsSlice.js';
import css from './Contact.module.css';

export default function Contact({ contact: { id, name, number } }) {
  const dispatch = useDispatch();
  const loading = useSelector(selectLoading);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join('');

  return (
    <article className={css.card}>
      <div className={css.avatar} aria-hidden="true">
        {initials}
      </div>
      <div className={css.details}>
        <p className={css.name}>{name}</p>
        <p className={css.number}>{number}</p>
      </div>
      <button
        type="button"
        className={css.delete}
        disabled={loading}
        onClick={() => dispatch(deleteContact(id))}
        aria-label={`Delete ${name}`}
      >
        Delete
      </button>
    </article>
  );
}
