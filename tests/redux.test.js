import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { createPhonebookStore } from '../src/redux/store.js';
import { fetchContacts, addContact, deleteContact } from '../src/redux/contactsOps.js';
import {
  contactsReducer,
  selectContacts,
  selectLoading,
  selectError,
  selectFilteredContacts,
} from '../src/redux/contactsSlice.js';
import { changeFilter, filtersReducer, selectNameFilter } from '../src/redux/filtersSlice.js';

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));

const endpoint = 'https://example.mockapi.io/api/v1/contacts';
const rosie = { id: '1', name: 'Rosie Simpson', number: '459-12-56' };
const alex = { id: 'server-assigned-id', name: 'Alex Morgan', number: '555-12-34' };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('VITE_CONTACTS_URL', endpoint);
});
afterEach(() => vi.unstubAllEnvs());

describe('Async Redux Phonebook', () => {
  it('uses the exact initial state and operation types', () => {
    expect(createPhonebookStore().getState()).toEqual({
      contacts: { items: [], loading: false, error: null },
      filters: { name: '' },
    });
    expect(fetchContacts.typePrefix).toBe('contacts/fetchAll');
    expect(addContact.typePrefix).toBe('contacts/addContact');
    expect(deleteContact.typePrefix).toBe('contacts/deleteContact');
    expect(filtersReducer(undefined, changeFilter('alex'))).toEqual({ name: 'alex' });
  });

  it('gets contacts on demand and exposes loading state and selectors', async () => {
    let resolveRequest;
    axios.get.mockReturnValue(new Promise((resolve) => (resolveRequest = resolve)));
    const store = createPhonebookStore();
    const result = store.dispatch(fetchContacts());
    expect(selectLoading(store.getState())).toBe(true);
    expect(selectError(store.getState())).toBeNull();
    expect(axios.get).toHaveBeenCalledWith(endpoint, expect.objectContaining({ timeout: 15000 }));
    resolveRequest({ data: [rosie] });
    expect(await result.unwrap()).toEqual([rosie]);
    expect(selectContacts(store.getState())).toEqual([rosie]);
    expect(selectLoading(store.getState())).toBe(false);
  });

  it('posts name and number only, storing the ID assigned by the backend', async () => {
    axios.post.mockResolvedValue({ data: alex });
    const store = createPhonebookStore();
    const result = store.dispatch(addContact({ name: alex.name, number: alex.number }));
    expect(selectLoading(store.getState())).toBe(true);
    expect(axios.post).toHaveBeenCalledWith(
      endpoint,
      { name: alex.name, number: alex.number },
      expect.objectContaining({ timeout: 15000 }),
    );
    await result.unwrap();
    expect(selectContacts(store.getState())).toEqual([alex]);
    expect(selectLoading(store.getState())).toBe(false);
  });

  it('deletes the requested server ID after the HTTP request succeeds', async () => {
    axios.get.mockResolvedValue({ data: [rosie, alex] });
    axios.delete.mockResolvedValue({ data: alex });
    const store = createPhonebookStore();
    await store.dispatch(fetchContacts());
    const result = store.dispatch(deleteContact(alex.id));
    expect(selectLoading(store.getState())).toBe(true);
    expect(selectContacts(store.getState())).toEqual([rosie, alex]);
    await result.unwrap();
    expect(axios.delete).toHaveBeenCalledWith(
      `${endpoint}/${alex.id}`,
      expect.objectContaining({ timeout: 15000 }),
    );
    expect(selectContacts(store.getState())).toEqual([rosie]);
    expect(selectLoading(store.getState())).toBe(false);
  });

  it.each([
    ['GET', fetchContacts, undefined, 'get'],
    ['POST', addContact, { name: alex.name, number: alex.number }, 'post'],
    ['DELETE', deleteContact, rosie.id, 'delete'],
  ])('handles a rejected %s without losing existing contacts', async (_, thunk, arg, method) => {
    axios.get.mockResolvedValueOnce({ data: [rosie] });
    const store = createPhonebookStore();
    await store.dispatch(fetchContacts());
    axios[method].mockRejectedValueOnce(new Error('Network unavailable'));
    const rejected = await store.dispatch(thunk(arg));
    expect(rejected.meta.rejectedWithValue).toBe(true);
    expect(rejected.payload).toBe('Network unavailable');
    expect(selectError(store.getState())).toBe('Network unavailable');
    expect(selectLoading(store.getState())).toBe(false);
    expect(selectContacts(store.getState())).toEqual([rosie]);
  });

  it('clears the previous error when retrying and replaces contacts after successful GET', async () => {
    axios.get.mockRejectedValueOnce(new Error('Offline'));
    const store = createPhonebookStore();
    await store.dispatch(fetchContacts());
    expect(selectError(store.getState())).toBe('Offline');
    axios.get.mockResolvedValueOnce({ data: [alex] });
    const retry = store.dispatch(fetchContacts());
    expect(selectError(store.getState())).toBeNull();
    expect(selectLoading(store.getState())).toBe(true);
    await retry;
    expect(selectContacts(store.getState())).toEqual([alex]);
  });

  it('does not request a missing backend URL', async () => {
    vi.stubEnv('VITE_CONTACTS_URL', '');
    const store = createPhonebookStore();
    await store.dispatch(fetchContacts());
    expect(axios.get).not.toHaveBeenCalled();
    expect(selectError(store.getState())).toMatch(/Configure VITE_CONTACTS_URL/);
  });

  it('rejects malformed backend data without breaking the UI', async () => {
    axios.get.mockResolvedValue({ data: [{ id: '1', name: 123 }] });
    const store = createPhonebookStore();
    const result = await store.dispatch(fetchContacts());
    expect(result.meta.rejectedWithValue).toBe(true);
    expect(selectContacts(store.getState())).toEqual([]);
    expect(selectError(store.getState())).toMatch(/Invalid contacts response/);
  });

  it('prevents concurrent requests, including duplicate mount effects in Strict Mode', async () => {
    let resolveRequest;
    axios.get.mockReturnValue(new Promise((resolve) => (resolveRequest = resolve)));
    const store = createPhonebookStore();
    const pending = store.dispatch(fetchContacts());
    const duplicate = await store.dispatch(fetchContacts());
    const concurrent = await store.dispatch(addContact({ name: alex.name, number: alex.number }));
    expect(duplicate.meta.condition).toBe(true);
    expect(concurrent.meta.condition).toBe(true);
    expect(axios.get).toHaveBeenCalledTimes(1);
    expect(axios.post).not.toHaveBeenCalled();
    resolveRequest({ data: [rosie] });
    await pending;
  });

  it('memoizes filtered contacts across changes to loading and error', () => {
    const state = {
      contacts: { items: [rosie, alex], loading: false, error: null },
      filters: { name: ' aLeX ' },
    };
    expect(selectNameFilter(state)).toBe(' aLeX ');
    const result = selectFilteredContacts(state);
    expect(result).toEqual([alex]);
    const changedStatus = {
      ...state,
      contacts: { ...state.contacts, loading: true, error: 'Error' },
    };
    expect(selectFilteredContacts(changedStatus)).toBe(result);
    expect(selectFilteredContacts({ ...state, filters: { name: '555' } })).toEqual([]);
    expect(
      contactsReducer(state.contacts, fetchContacts.rejected(new Error('Failed'), 'request-1'))
        .error,
    ).toBe('Failed');
  });
});
