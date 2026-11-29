import { Link } from "react-router-dom";
import Button from "../components/common/Button";

export function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-5xl font-semibold text-emerald-deep">404</p>
      <div>
        <h1 className="text-lg font-semibold text-forest-900">Page not found</h1>
        <p className="mt-1 text-sm text-slate-500">The page you are looking for does not exist in the admin panel.</p>
      </div>
      <Button as={Link} to="/dashboard">
        Back to dashboard
      </Button>
    </div>
  );
}

export default NotFound;
