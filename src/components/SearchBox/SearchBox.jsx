import { useId } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { changeFilter, selectNameFilter } from '../../redux/filtersSlice.js';
import css from './SearchBox.module.css';

export default function SearchBox() {
  const value = useSelector(selectNameFilter);
  const dispatch = useDispatch();
  const searchId = useId();

  return (
    <div className={css.search}>
      <label htmlFor={searchId}>Find contacts by name</label>
      <input
        type="search"
        id={searchId}
        value={value}
        onChange={(event) => dispatch(changeFilter(event.target.value))}
        placeholder="Search contacts"
        autoComplete="off"
      />
    </div>
  );
}
