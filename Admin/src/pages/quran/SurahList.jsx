import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, Pencil, Plus, Power, Trash2 } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import DataTable from "../../components/tables/DataTable";
import Button from "../../components/common/Button";
import RowActions from "../../components/common/RowActions";
import { StatusBadge } from "../../components/common/Badge";
import ConfirmDialog from "../../components/modals/ConfirmDialog";
import { Select } from "../../components/forms/FormControls";
import useResource from "../../hooks/useResource";
import quranService from "../../services/quranService";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";

const surahResource = {
  list: () => quranService.listSurahs(),
  create: (p) => quranService.createSurah(p),
  update: (id, p) => quranService.updateSurah(id, p),
  remove: (id) => quranService.deleteSurah(id),
  removeMany: async (ids) => Promise.all(ids.map((id) => quranService.deleteSurah(id))),
};

export function SurahList() {
  const { items, loading, error, refetch, update, remove, removeMany } = useResource(surahResource);
  const [revelation, setRevelation] = useState("");
  const [status, setStatus] = useState("");
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();

  const rows = items.filter(
    (s) => (!revelation || s.revelation === revelation) && (!status || s.status === status)
  );

const toggleStatus = async (row) => {
  try {
    const next = row.status === "disabled" ? "published" : "disabled";

    await update(row.id, {
      status: next,
    });

    await refetch();

    toast.success(
      `Surah ${row.transliteration} ${
        next === "disabled" ? "disabled" : "enabled"
      }.`,
    );
  } catch (error) {
    toast.error(error?.message || "Failed to update Surah status.");
  }
};

  const columns = [
    { key: "number", header: "#", className: "w-12 font-semibold text-forest-900" },
    {
      key: "arabicName",
      header: "Arabic name",
      render: (r) => <span className="text-base text-forest-900">{r.arabicName}</span>,
    },
    { key: "transliteration", header: "Transliteration", render: (r) => <span className="font-medium">{r.transliteration}</span> },
    { key: "englishName", header: "English name" },
    { key: "ayahCount", header: "Ayahs" },
    { key: "revelation", header: "Revelation" },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "updatedAt", header: "Last updated", render: (r) => formatDate(r.updatedAt) },
  ];

  return (
    <>
      <PageHeader
        title="Surahs"
        description="Structured Surah listing served to the website and mobile app through the Quran API."
        actions={
          <Button as={Link} to="/quran/surahs/new" icon={Plus}>
            Add Surah
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchKeys={["transliteration", "englishName", "arabicName", "number"]}
        searchPlaceholder="Search Surah name or number…"
        selectable
        onBulkDelete={(ids, clear) =>
          setConfirm({
            title: "Delete selected Surahs?",
            message: `${ids.length} Surah record(s) will be permanently deleted, including their Ayah content.`,
            onConfirm: async () => {
              await removeMany(ids);
              clear();
              toast.success("Selected Surahs deleted.");
            },
          })
        }
        filters={
          <div className="flex gap-2">
            <Select
              aria-label="Filter by revelation"
              value={revelation}
              onChange={(e) => setRevelation(e.target.value)}
              placeholder="All revelations"
              options={["Meccan", "Medinan"]}
              className="w-36"
            />
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="All statuses"
              options={["published", "draft", "disabled"]}
              className="w-36"
            />
          </div>
        }
        emptyTitle="No Surahs found."
        emptyDescription="Add a Surah record to start building the structured Quran listing."
        emptyActionLabel="Add Surah"
        onEmptyAction={() => navigate("/quran/surahs/new")}
        mobileCard={(r) => (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-forest-900">
                {r.number}. {r.transliteration}
              </p>
              <StatusBadge status={r.status} />
            </div>
            <p className="text-lg text-forest-900">{r.arabicName}</p>
            <p className="text-xs text-slate-500">
              {r.englishName} · {r.ayahCount} ayahs · {r.revelation}
            </p>
          </div>
        )}
        rowActions={(row) => (
          <RowActions
            actions={[
              { icon: Eye, label: "View", onClick: () => navigate(`/quran/surahs/${row.id}`) },
              { icon: Pencil, label: "Edit", onClick: () => navigate(`/quran/surahs/${row.id}`) },
              { icon: Power, label: row.status === "disabled" ? "Enable" : "Disable", onClick: () => toggleStatus(row) },
              {
                icon: Trash2,
                label: "Delete",
                tone: "danger",
                onClick: () =>
                  setConfirm({
                    title: "Delete this Surah?",
                    message: `“${row.transliteration}” and its Ayah records will be permanently removed.`,
                    onConfirm: async () => {
                      await remove(row.id);
                      toast.success("Surah deleted.");
                    },
                  }),
              },
            ]}
          />
        )}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        message={confirm?.message}
        onConfirm={confirm?.onConfirm}
      />
    </>
  );
}

export default SurahList;
