import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchContacts } from '../../redux/contactsOps.js';
import ContactsForm from '../ContactsForm/ContactsForm.jsx';
import ContactList from '../ContactList/ContactList.jsx';
import SearchBox from '../SearchBox/SearchBox.jsx';
import {
  selectContacts,
  selectFilteredContacts,
  selectLoading,
  selectError,
} from '../../redux/contactsSlice.js';
import css from './App.module.css';

export default function App() {
  const dispatch = useDispatch();
  const contacts = useSelector(selectContacts);
  const visibleContacts = useSelector(selectFilteredContacts);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  useEffect(() => {
    dispatch(fetchContacts());
  }, [dispatch]);

  return (
    <main className={css.page}>
      <header className={css.header}>
        <h1>Phonebook</h1>
      </header>

      <div className={css.layout}>
        <ContactsForm />
        <section className={css.contacts} aria-labelledby="contacts-title">
          <div className={css.sectionHeader}>
            <h2 id="contacts-title">Contacts</h2>
            <span className={css.count} role="status">
              {visibleContacts.length} of {contacts.length}
            </span>
          </div>
          <SearchBox />
          {loading && (
            <p className={css.requestStatus} role="status">
              Updating contacts…
            </p>
          )}
          {error && (
            <div className={css.requestError}>
              <p role="alert">Unable to update contacts: {error}</p>
              <button type="button" onClick={() => dispatch(fetchContacts())} disabled={loading}>
                Refresh contacts
              </button>
            </div>
          )}
          <ContactList />
        </section>
      </div>
    </main>
  );
}
