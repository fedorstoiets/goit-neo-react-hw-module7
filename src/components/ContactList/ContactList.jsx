import { useSelector } from 'react-redux';
import {
  selectContacts,
  selectFilteredContacts,
  selectLoading,
  selectError,
} from '../../redux/contactsSlice.js';
import Contact from '../Contact/Contact.jsx';
import css from './ContactList.module.css';

export default function ContactList() {
  const contacts = useSelector(selectFilteredContacts);
  const hasContacts = useSelector(selectContacts).length > 0;
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  if (contacts.length === 0) {
    if (!hasContacts && (loading || error)) return null;
    return (
      <p className={css.empty} role="status">
        {hasContacts ? 'No matching contacts.' : 'No contacts yet. Add your first contact.'}
      </p>
    );
  }

  return (
    <ul className={css.list}>
      {contacts.map((contact) => (
        <li key={contact.id}>
          <Contact contact={contact} />
        </li>
      ))}
    </ul>
  );
}
