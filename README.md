# Phonebook — Async Redux

Neoversity React final homework: Theme 14 (Asynchronous Redux and memoization), Module 7.

This project refactors [Module 6](https://github.com/fedorstoiets/goit-neo-react-hw-module6) to store contacts remotely instead of in local storage. It keeps the original Phonebook interface and Formik/Yup validation, with asynchronous Redux Toolkit operations, Axios HTTP requests, loading/error handling, and a memoized contact selector.

## Configure the personal MockAPI backend

1. Sign in at [MockAPI](https://mockapi.io/) using GitHub and create a free project.
2. Add a resource named `contacts`. Its schema should contain `id` (automatic), `name` (string), and `number` (string).
3. Copy the full collection endpoint ending in `/contacts`.
4. Copy `.env.example` to `.env.local` and set `VITE_CONTACTS_URL` to that endpoint. The endpoint is public, not an API secret. Use fictional contacts only.

PowerShell:

```powershell
Copy-Item .env.example .env.local
code .env.local
npm ci
npm run dev
```

Use Node.js 22.12+ (or a compatible newer release). Open the Vite address. Restart the server after changing the environment variable.

Without a configured endpoint, the app displays a setup error instead of making requests to an unrelated backend. No simulated data is included in the production application.

## Redux architecture

```js
{
  contacts: { items: [], loading: false, error: null },
  filters: { name: '' }
}
```

- `src/redux/store.js` — Redux Toolkit `configureStore`, with no persistence middleware.
- `src/redux/contactsOps.js` — `createAsyncThunk` operations `fetchContacts` (GET), `addContact` (POST), and `deleteContact` (DELETE). Errors are passed to `rejectWithValue`.
- `src/redux/contactsSlice.js` — handles pending, fulfilled, and rejected actions in `extraReducers`; exports `selectContacts`, `selectLoading`, `selectError`, and memoized `selectFilteredContacts`.
- `src/redux/filtersSlice.js` — `changeFilter` and `selectNameFilter`.

The contact ID comes from the backend. No contact data is saved locally. A new page load fetches the latest contacts. The filter remains local to the Redux store and resets on refresh. Requests are serialized while the loading flag is true to prevent duplicate mount requests and conflicting mutations.

## Components

- `App` — fetches on mount, renders progress/error feedback and contact counts.
- `ContactsForm` — validates required fields (3–50 characters), dispatches POST, clears the form only after success.
- `ContactList` — selects memoized filtered contacts; receives no props.
- `Contact` — renders the supplied contact, dispatches DELETE by backend ID.
- `SearchBox` — updates the Redux name filter, without additional HTTP requests.

Every component has a separate JSX and matching CSS Module file and a default export.

## Verify

```bash
npm run format:check
npm run lint
npm test
npm run build
```

The automated tests mock the remote HTTP API. They cover all three operation outcomes, selector memoization, validation, request serialization, UI feedback, and server re-fetch on mount. An actual MockAPI endpoint is required to verify the live backend.

## Deploy on Vercel

Import the repository, select Vite, and add the public full contacts collection endpoint as `VITE_CONTACTS_URL` in Environment Variables before deploying. The output directory is `dist`.
