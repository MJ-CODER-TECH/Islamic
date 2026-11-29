import { Link } from "react-router-dom";
import { BookOpen, FileText, ArrowRight, Smartphone, Globe } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import { PlaceholderNotice } from "../../components/common/States";

export function QuranOverview() {
  return (
    <>
      <PageHeader
        title="Quran Management"
        description="The Quran module is intentionally split into two independent systems: the structured Surah / Ayah database and the downloadable Quran PDF."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon={BookOpen}
            title="Structured Surah listing"
            description="Surah metadata and Ayah-level content"
          />
          <CardBody className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              Manage Surah records (number, Arabic name, transliteration, English name, Ayah count, revelation
              type, status) and the Ayah content underneath each Surah. This structured data is served through the
              API and rendered natively by both the website and the mobile application.
            </p>
            <ul className="space-y-1 text-xs text-slate-500">
              <li>• <code>GET /quran/surahs</code> · <code>POST /quran/surahs</code></li>
              <li>• <code>GET /quran/surahs/:id/ayahs</code> · <code>POST /quran/ayahs</code></li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button as={Link} to="/quran/surahs" icon={BookOpen} iconRight={ArrowRight}>
                Manage Surahs
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={FileText} title="Quran PDF" description="Separate offline/bundled document system" />
          <CardBody className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              The Quran PDF is a completely separate module. It is uploaded, versioned and enabled here, and is
              intended to be bundled for offline reading inside the mobile application.
            </p>
            <ul className="space-y-1 text-xs text-slate-500">
              <li>• <code>GET /quran/pdf</code> · <code>POST /quran/pdf</code> · <code>PUT /quran/pdf</code></li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="secondary" as={Link} to="/quran/pdf" icon={FileText} iconRight={ArrowRight}>
                Manage PDF
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Distribution" description="How Quran data reaches each platform" />
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-forest-900">
              <Globe size={15} className="text-emerald-deep" /> Website
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Consumes the structured Surah/Ayah API and links to the published PDF version.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-forest-900">
              <Smartphone size={15} className="text-gold" /> Mobile application
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Consumes the same structured API and bundles the enabled PDF for offline reading.
            </p>
          </div>
          <PlaceholderNotice className="sm:col-span-2">
            Quran content shown in this panel is placeholder data. No Quran text architecture is hard-coded — all
            records come from the API service layer.
          </PlaceholderNotice>
        </CardBody>
      </Card>
    </>
  );
}

export default QuranOverview;
