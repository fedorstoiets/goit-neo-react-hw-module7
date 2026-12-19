import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import axios from 'axios';
import App from '../src/components/App/App.jsx';
import { createPhonebookStore } from '../src/redux/store.js';

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));
const endpoint = 'https://example.mockapi.io/api/v1/contacts';
const rosie = { id: '1', name: 'Rosie Simpson', number: '459-12-56' };
const hermione = { id: '2', name: 'Hermione Kline', number: '443-89-12' };
const alex = { id: 'generated-by-server', name: 'Alex Morgan', number: '555-12-34' };

function renderPhonebook() {
  const store = createPhonebookStore();
  const view = render(
    <StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </StrictMode>,
  );
  return { ...view, store };
}

async function ready() {
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Add contact' }).disabled).toBe(false),
  );
}

function fillForm(name, number) {
  fireEvent.change(screen.getByLabelText('Name', { exact: true }), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('Number', { exact: true }), { target: { value: number } });
}
function submitForm() {
  fireEvent.click(screen.getByRole('button', { name: 'Add contact' }));
}
function search(value) {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('VITE_CONTACTS_URL', endpoint);
  axios.get.mockResolvedValue({ data: [rosie, hermione] });
  axios.post.mockResolvedValue({ data: alex });
  axios.delete.mockResolvedValue({ data: rosie });
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('Async Phonebook UI', () => {
  it('requests contacts on mount once, showing loading and disabling mutations until ready', async () => {
    let resolveRequest;
    axios.get.mockReturnValue(new Promise((resolve) => (resolveRequest = resolve)));
    renderPhonebook();
    expect(screen.getByText('Updating contacts…')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add contact' }).disabled).toBe(true);
    expect(axios.get).toHaveBeenCalledTimes(1);
    await act(async () => resolveRequest({ data: [rosie, hermione] }));
    expect(screen.getByText('Rosie Simpson')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText('Updating contacts…')).toBeNull();
  });

  it('shows empty state when backend has no contacts', async () => {
    axios.get.mockResolvedValue({ data: [] });
    renderPhonebook();
    await ready();
    expect(screen.getByText('No contacts yet. Add your first contact.')).toBeTruthy();
  });

  it('filters by name case-insensitively without new HTTP requests', async () => {
    renderPhonebook();
    await screen.findByText('Rosie Simpson');
    search('hErMiOnE');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Hermione Kline')).toBeTruthy();
    search('443-89-12');
    expect(screen.getByText('No matching contacts.')).toBeTruthy();
    search('');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  it('adds a contact with a backend-generated ID, clearing the form only after success', async () => {
    const { store } = renderPhonebook();
    await ready();
    fillForm('  Alex Morgan  ', ' 555-12-34 ');
    submitForm();
    await screen.findByText('Alex Morgan');
    await ready();
    expect(axios.post).toHaveBeenCalledWith(
      endpoint,
      { name: alex.name, number: alex.number },
      expect.any(Object),
    );
    expect(store.getState().contacts.items).toEqual([rosie, hermione, alex]);
    expect(screen.getByLabelText('Name', { exact: true }).value).toBe('');
    expect(screen.getByLabelText('Number', { exact: true }).value).toBe('');
  });

  it('keeps the form values and displays an error after a failed POST', async () => {
    axios.post.mockRejectedValue(new Error('POST failed'));
    renderPhonebook();
    await ready();
    fillForm(alex.name, alex.number);
    submitForm();
    await screen.findByText(/POST failed/);
    await ready();
    expect(screen.getByLabelText('Name', { exact: true }).value).toBe(alex.name);
    expect(screen.getByLabelText('Number', { exact: true }).value).toBe(alex.number);
    expect(screen.queryByText('Alex Morgan', { exact: true })).toBeNull();
  });

  it('shows required validation errors and makes no invalid POST', async () => {
    renderPhonebook();
    await ready();
    submitForm();
    expect(await screen.findByText('Name is required')).toBeTruthy();
    expect(await screen.findByText('Number is required')).toBeTruthy();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it.each([
    ['Al', '12', 'at least 3'],
    ['A'.repeat(51), '1'.repeat(51), 'at most 50'],
  ])(
    'validates name and number lengths without making a request',
    async (name, number, message) => {
      renderPhonebook();
      await ready();
      fillForm(name, number);
      submitForm();
      expect(await screen.findByText(`Name must be ${message} characters`)).toBeTruthy();
      expect(await screen.findByText(`Number must be ${message} characters`)).toBeTruthy();
      expect(axios.post).not.toHaveBeenCalled();
    },
  );

  it('deletes the correct backend ID while filtered', async () => {
    renderPhonebook();
    await screen.findByText('Rosie Simpson');
    search('rosie');
    fireEvent.click(screen.getByRole('button', { name: 'Delete Rosie Simpson' }));
    await screen.findByText('No matching contacts.');
    expect(axios.delete).toHaveBeenCalledWith(`${endpoint}/1`, expect.any(Object));
    search('');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Hermione Kline')).toBeTruthy();
  });

  it('retains the contact when backend deletion fails', async () => {
    axios.delete.mockRejectedValue(new Error('DELETE failed'));
    renderPhonebook();
    await screen.findByText('Rosie Simpson');
    fireEvent.click(screen.getByRole('button', { name: 'Delete Rosie Simpson' }));
    await screen.findByText(/DELETE failed/);
    expect(screen.getByText('Rosie Simpson')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('displays an initial HTTP error and allows users to refresh successfully', async () => {
    axios.get.mockRejectedValueOnce(new Error('GET failed'));
    renderPhonebook();
    await screen.findByText(/GET failed/);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh contacts' }));
    await screen.findByText('Rosie Simpson');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(axios.get).toHaveBeenCalledTimes(2);
  });

  it('loads updated server contacts on a new mount, not local storage', async () => {
    const { unmount } = renderPhonebook();
    await screen.findByText('Rosie Simpson');
    search('rosie');
    unmount();
    axios.get.mockResolvedValue({ data: [alex] });
    renderPhonebook();
    await screen.findByText('Alex Morgan');
    expect(screen.getByRole('searchbox').value).toBe('');
    expect(screen.queryByText('Rosie Simpson')).toBeNull();
    expect(axios.get).toHaveBeenCalledTimes(2);
  });
});
