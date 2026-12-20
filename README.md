# React Homework — Module 7: Asynchronous Redux and Memoization

**Neoversity | React | Homework 14**

Phonebook is a responsive contact manager that stores contacts on a remote MockAPI backend. It refactors [Module 6](https://github.com/fedorstoiets/goit-neo-react-hw-module6) to replace local persistence with asynchronous Redux Toolkit operations, Axios requests, and memoized selectors.

## Submission links

- [GitHub repository](https://github.com/fedorstoiets/goit-neo-react-hw-module7)
- [Live application on Vercel](https://goit-neo-react-hw-module7-kappa-ten.vercel.app/)
- [Download repository ZIP](https://github.com/fedorstoiets/goit-neo-react-hw-module7/archive/refs/heads/main.zip)

## Features

- Load the current contact collection from MockAPI when the application opens.
- Create contacts using a Formik form with Yup validation. Name and phone number are required and must each contain 3–50 characters.
- Delete contacts by their server-generated IDs.
- Filter contacts by name, regardless of letter case, without another HTTP request.
- Display the number of visible and total contacts, loading feedback, empty states, and recoverable request errors.
- Keep contacts available after page refresh through the backend, without local storage or Redux Persist.
- Use a responsive layout and accessible form labels and buttons.

## Technology stack

| Technology                 | Purpose                                            |
| -------------------------- | -------------------------------------------------- |
| React                      | Component-based UI and hooks                       |
| Vite                       | Development server and production build            |
| Redux Toolkit              | Store, slices, async thunks and memoized selectors |
| React Redux                | Provider, useSelector, useDispatch                 |
| Axios                      | HTTP requests                                      |
| MockAPI                    | Remote REST contact collection                     |
| Formik and Yup             | Form handling and validation                       |
| CSS Modules                | Component-scoped styling                           |
| ESLint and Prettier        | Code quality and formatting                        |
| Vitest and Testing Library | Automated tests                                    |
| GitHub Actions and Vercel  | Continuous integration and hosting                 |

## Redux architecture

The initial state has two slices:

```js
{
  contacts: { items: [], loading: false, error: null },
  filters: { name: '' }
}
```

### Async operations

The operations in `src/redux/contactsOps.js` use `createAsyncThunk` and Axios:

| Operation       | Action type              | HTTP method          |
| --------------- | ------------------------ | -------------------- |
| `fetchContacts` | `contacts/fetchAll`      | GET /contacts        |
| `addContact`    | `contacts/addContact`    | POST /contacts       |
| `deleteContact` | `contacts/deleteContact` | DELETE /contacts/:id |

Network failures are handled with `try/catch` and `rejectWithValue`. The contacts slice handles pending, fulfilled, and rejected actions with `extraReducers`. The loading state prevents duplicate simultaneous requests and conflicting mutations.

### Selectors and filtering

- `selectContacts` returns the contact collection.
- `selectLoading` and `selectError` return request state.
- `selectNameFilter` returns the search text.
- `selectFilteredContacts` uses `createSelector` to memoize filtering by contact name.
- `changeFilter` updates the filter independently of the server.

The root component dispatches `fetchContacts` on mount using `useEffect` with the stable `dispatch` dependency. Components read state and dispatch actions directly instead of passing state through the component tree. Contact receives its own contact as a prop.

## Project structure

```text
src/
├── components/
│   ├── App/
│   ├── Contact/
│   ├── ContactList/
│   ├── ContactsForm/
│   └── SearchBox/
├── redux/
│   ├── contactsOps.js
│   ├── contactsSlice.js
│   ├── filtersSlice.js
│   └── store.js
├── index.css
└── main.jsx
tests/
.env.example
.github/workflows/ci.yml
package.json
package-lock.json
vite.config.js
vercel.json
```

Each component directory contains its matching JSX and CSS Module file. All React components use default exports.

| Component    | Responsibility                                                     |
| ------------ | ------------------------------------------------------------------ |
| App          | Fetch contacts on mount, render layout, counts, loading and errors |
| ContactsForm | Validate and submit a new contact; reset only on success           |
| SearchBox    | Update the controlled Redux filter                                 |
| ContactList  | Render memoized filtered contacts                                  |
| Contact      | Render contact details and request deletion by ID                  |

## Local development

Use Node.js 22.12+ or a compatible newer version.

```powershell
git clone https://github.com/fedorstoiets/goit-neo-react-hw-module7.git
cd goit-neo-react-hw-module7
npm ci
Copy-Item .env.example .env.local
code .env.local
```

### Configure MockAPI

1. Create a project at [MockAPI](https://mockapi.io/).
2. Add a resource named `contacts`, with `id` (automatic), `name` (string), and `number` (string).
3. Copy the full collection endpoint, including `/contacts`.
4. Place it in `.env.local`:

```dotenv
VITE_CONTACTS_URL=https://YOUR_PROJECT_ID.mockapi.io/contacts
```

The MockAPI endpoint is public. Use fictional contact details only. Local environment files are not committed. If the endpoint is missing or invalid, the application displays a configuration error rather than using simulated data or an unrelated backend.

Start the development server:

```bash
npm run dev
```

Open the address printed by Vite. Restart the server after changing environment variables.

## Verification and code quality

```bash
npm run format:check
npm run lint
npm test
npm run build
```

All four checks passed, including **24 automated tests** covering Redux request lifecycles, memoized filtering, validation, request serialization, feedback, and server re-fetching. Tests mock the HTTP API so that they do not modify the live contact collection. GitHub Actions runs the checks on repository updates.

### Live deployment smoke test

Verified on December 20, 2026 using the actual deployed application and MockAPI backend:

| Test                                                 | Result   |
| ---------------------------------------------------- | -------- |
| Initial GET request                                  | HTTP 200 |
| Required-field validation                            | Passed   |
| POST new fictional contact                           | HTTP 201 |
| Display new contact and clear form                   | Passed   |
| Case-insensitive search and no-match condition       | Passed   |
| Reload and retrieve the saved contact                | Passed   |
| DELETE the temporary contact                         | HTTP 200 |
| Reload and confirm deletion                          | Passed   |
| Browser console warnings, errors and failed requests | None     |

Only the temporary test contact was deleted.

## Deploy on Vercel

1. Import the GitHub repository into Vercel.
2. Select Vite as the framework preset.
3. Set `VITE_CONTACTS_URL` to the project's full MockAPI contacts endpoint in Environment Variables.
4. Use `npm run build` as the build command and `dist` as the output directory.
5. Deploy from the `main` branch. Redeploy after changing build-time environment variables.

## Homework acceptance checklist

- [x] Repository named `goit-neo-react-hw-module7`.
- [x] Source repository and live Vercel links.
- [x] Vite project.
- [x] No errors or warnings in the browser during the live smoke test.
- [x] Matching JSX and CSS Module files in individual component directories.
- [x] Default exports for React components.
- [x] Clean, Prettier-formatted JavaScript.
- [x] Redux Toolkit for state management.
- [x] CSS Modules for styling.

The project also implements the required three asynchronous operations, contacts and filters slices, memoized filtering, and remote persistence without Redux Persist.
