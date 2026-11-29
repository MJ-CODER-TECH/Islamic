import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Send } from "lucide-react";
import AuthLayout from "./AuthLayout";
import Button from "../../components/common/Button";
import { Input } from "../../components/forms/FormControls";
import { useForm } from "../../hooks/useForm";
import authService from "../../services/authService";
import { isEmail, required } from "../../utils/validators";

const schema = {
  email: [required, (v) => (isEmail(v) ? "" : "Enter a valid email address.")],
};

export function ForgotPassword() {
  const [status, setStatus] = useState(null); // { type, message }
  const form = useForm({ email: "" }, schema);

  const onSubmit = form.handleSubmit(async (values) => {
    setStatus(null);
    try {
      const res = await authService.forgotPassword(values.email);
      setStatus({ type: "success", message: res.message });
    } catch (err) {
      setStatus({ type: "error", message: err.message || "Unable to send the reset link." });
    }
  });

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter the email linked to your administrator account and we will send a reset link."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1 text-emerald-deep hover:underline">
          <ArrowLeft size={13} /> Back to sign in
        </Link>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {status && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${
              status.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-deep"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {status.type === "success" ? (
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
            )}
            <p>{status.message}</p>
          </div>
        )}

        <Input
          label="Email address"
          name="email"
          type="email"
          placeholder="admin@example.com"
          required
          value={form.values.email}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
          error={form.errors.email}
        />

        <Button type="submit" className="w-full justify-center" loading={form.submitting} icon={Send}>
          Send reset link
        </Button>

        <p className="rounded-lg border border-dashed border-slate-200 bg-ivory/60 px-3 py-2 text-[11px] text-slate-500">
          Will call <code>POST /auth/forgot-password</code> once the backend is connected.
        </p>
      </form>
    </AuthLayout>
  );
}

export default ForgotPassword;
