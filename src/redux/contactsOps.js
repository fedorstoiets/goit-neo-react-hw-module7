import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

function getContactsUrl() {
  const endpoint = import.meta.env.VITE_CONTACTS_URL?.trim().replace(/\/+$/, '');
  if (!endpoint) {
    throw new Error('Configure VITE_CONTACTS_URL with your MockAPI /contacts endpoint.');
  }

  const url = new URL(endpoint);
  if (!['http:', 'https:'].includes(url.protocol) || !url.pathname.endsWith('/contacts')) {
    throw new Error('VITE_CONTACTS_URL must be a valid HTTP(S) URL ending in /contacts.');
  }
  return endpoint;
}

function isContact(contact) {
  return (
    contact &&
    typeof contact.id === 'string' &&
    typeof contact.name === 'string' &&
    typeof contact.number === 'string'
  );
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : 'Unable to complete the contacts request.';
}

// Serializing requests prevents stale GET results from overwriting a concurrent mutation.
// It also avoids duplicate initial GET requests in React Strict Mode.
const canRequest = (_, { getState }) => !getState().contacts.loading;
const requestOptions = (signal) => ({ signal, timeout: 15000 });

export const fetchContacts = createAsyncThunk(
  'contacts/fetchAll',
  async (_, thunkAPI) => {
    try {
      const response = await axios.get(getContactsUrl(), requestOptions(thunkAPI.signal));
      if (
        !Array.isArray(response.data) ||
        !response.data.every(isContact) ||
        new Set(response.data.map(({ id }) => id)).size !== response.data.length
      ) {
        throw new Error('Invalid contacts response. Check the MockAPI resource schema.');
      }
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  },
  { condition: canRequest },
);

export const addContact = createAsyncThunk(
  'contacts/addContact',
  async ({ name, number }, thunkAPI) => {
    try {
      const response = await axios.post(
        getContactsUrl(),
        { name, number },
        requestOptions(thunkAPI.signal),
      );
      if (!isContact(response.data)) {
        throw new Error('Invalid new contact response. Check the MockAPI resource schema.');
      }
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  },
  { condition: canRequest },
);

export const deleteContact = createAsyncThunk(
  'contacts/deleteContact',
  async (contactId, thunkAPI) => {
    try {
      await axios.delete(
        `${getContactsUrl()}/${encodeURIComponent(contactId)}`,
        requestOptions(thunkAPI.signal),
      );
      return contactId;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  },
  { condition: canRequest },
);
