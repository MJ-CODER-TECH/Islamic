import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, LogIn } from "lucide-react";
import AuthLayout from "./AuthLayout";
import Button from "../../components/common/Button";
import { Checkbox, Input } from "../../components/forms/FormControls";
import { useForm } from "../../hooks/useForm";
import { useAuth } from "../../context/AuthContext";
import { isEmail, required } from "../../utils/validators";

const schema = {
  email: [required, (v) => (isEmail(v) ? "" : "Enter a valid email address.")],
  password: [required, (v) => (String(v).length >= 6 ? "" : "Password must be at least 6 characters.")],
};

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);

  const form = useForm({ email: "", password: "" }, schema);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError("");
    try {
      await login({ ...values, remember });
      setSuccess(true);
      const to = location.state?.from?.pathname || "/dashboard";
      setTimeout(() => navigate(to, { replace: true }), 500);
    } catch (err) {
      setFormError(err.message || "Unable to sign in. Please check your credentials.");
    }
  });

  return (
    <AuthLayout
      title="Sign in to the admin panel"
      description="Use your administrator account to manage content for the website and mobile app."
      footer={
        <span>
          Protected area. Unauthorized access attempts are recorded in the activity logs.
        </span>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p>{formError}</p>
          </div>
        )}
        {success && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-deep" role="status">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <p>Signed in successfully. Redirecting to the dashboard…</p>
          </div>
        )}

        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="admin@example.com"
          required
          value={form.values.email}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
          error={form.errors.email}
        />

        <div className="relative">
          <Input
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            required
            value={form.values.password}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.errors.password}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-[30px] rounded p-1 text-slate-400 transition hover:text-emerald-deep"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <Checkbox label="Remember me" checked={remember} onChange={setRemember} />
          <Link to="/forgot-password" className="text-xs font-medium text-emerald-deep hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full justify-center" loading={form.submitting} icon={LogIn}>
          Sign in
        </Button>

        <p className="rounded-lg border border-dashed border-slate-200 bg-ivory/60 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
          Backend not connected yet. Any valid email and a password of 6+ characters will open the panel so the
          interface can be reviewed. Authentication will call <code>POST /auth/login</code> once the API is live.
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
