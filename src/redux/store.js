import { configureStore } from '@reduxjs/toolkit';
import { contactsReducer } from './contactsSlice.js';
import { filtersReducer } from './filtersSlice.js';

export function createPhonebookStore() {
  return configureStore({
    reducer: {
      contacts: contactsReducer,
      filters: filtersReducer,
    },
  });
}

export const store = createPhonebookStore();
