import { useId } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addContact } from '../../redux/contactsOps.js';
import { selectLoading } from '../../redux/contactsSlice.js';
import { ErrorMessage, Field, Form, Formik } from 'formik';
import * as Yup from 'yup';
import css from './ContactsForm.module.css';

const validationSchema = Yup.object({
  name: Yup.string()
    .trim()
    .min(3, 'Name must be at least 3 characters')
    .max(50, 'Name must be at most 50 characters')
    .required('Name is required'),
  number: Yup.string()
    .trim()
    .min(3, 'Number must be at least 3 characters')
    .max(50, 'Number must be at most 50 characters')
    .required('Number is required'),
});

export default function ContactsForm() {
  const dispatch = useDispatch();
  const loading = useSelector(selectLoading);
  const nameId = useId();
  const numberId = useId();
  const headingId = useId();

  async function handleSubmit(values, { resetForm }) {
    const result = await dispatch(
      addContact({ name: values.name.trim(), number: values.number.trim() }),
    );
    if (addContact.fulfilled.match(result)) {
      resetForm();
    }
  }

  return (
    <section className={css.panel} aria-labelledby={headingId}>
      <h2 id={headingId} className={css.heading}>
        Add contact
      </h2>
      <Formik
        initialValues={{ name: '', number: '' }}
        validationSchema={validationSchema}
        onSubmit={handleSubmit}
      >
        {({ errors, touched, isSubmitting }) => (
          <Form className={css.form} noValidate>
            <div className={css.field}>
              <label htmlFor={nameId}>Name</label>
              <Field
                disabled={isSubmitting}
                id={nameId}
                name="name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Alex Morgan"
                aria-required="true"
                aria-invalid={Boolean(touched.name && errors.name)}
                aria-describedby={touched.name && errors.name ? `${nameId}-error` : undefined}
              />
              <ErrorMessage name="name">
                {(message) => (
                  <span id={`${nameId}-error`} className={css.error} role="alert">
                    {message}
                  </span>
                )}
              </ErrorMessage>
            </div>
            <div className={css.field}>
              <label htmlFor={numberId}>Number</label>
              <Field
                disabled={isSubmitting}
                id={numberId}
                name="number"
                type="tel"
                autoComplete="tel"
                placeholder="e.g. 555-12-34"
                aria-required="true"
                aria-invalid={Boolean(touched.number && errors.number)}
                aria-describedby={touched.number && errors.number ? `${numberId}-error` : undefined}
              />
              <ErrorMessage name="number">
                {(message) => (
                  <span id={`${numberId}-error`} className={css.error} role="alert">
                    {message}
                  </span>
                )}
              </ErrorMessage>
            </div>
            <button type="submit" className={css.submit} disabled={loading || isSubmitting}>
              Add contact
            </button>
          </Form>
        )}
      </Formik>
    </section>
  );
}
