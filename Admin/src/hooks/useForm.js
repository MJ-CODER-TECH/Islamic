import { useCallback, useState } from "react";
import { validate as runValidation } from "../utils/validators";

/** Minimal, dependency-free form state + validation hook. */
export function useForm(initialValues = {}, schema = {}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const setValue = useCallback((name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  const handleChange = useCallback(
    (e) => {
      const { name, type, value, checked } = e.target;
      setValue(name, type === "checkbox" ? checked : value);
    },
    [setValue]
  );

  const handleBlur = useCallback((e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  }, []);

  const validateAll = useCallback(() => {
    const result = runValidation(values, schema);
    setErrors(result);
    return Object.keys(result).length === 0;
  }, [values, schema]);

  const handleSubmit = useCallback(
    (onValid) => async (e) => {
      e?.preventDefault?.();
      if (!validateAll()) return false;
      setSubmitting(true);
      try {
        await onValid(values);
        return true;
      } finally {
        setSubmitting(false);
      }
    },
    [validateAll, values]
  );

  const reset = useCallback((next = initialValues) => {
    setValues(next);
    setErrors({});
    setTouched({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    values,
    errors,
    touched,
    submitting,
    setValues,
    setValue,
    setErrors,
    handleChange,
    handleBlur,
    handleSubmit,
    validateAll,
    reset,
  };
}

export default useForm;
