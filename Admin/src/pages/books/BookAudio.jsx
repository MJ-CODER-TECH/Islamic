import BookCrudPage from "./BookCrudPage";
import { StatusBadge } from "../../components/common/Badge";
import {
  bookService,
  bookChapterService,
  bookAudioService,
} from "../../services/booksService";
import { formatDate } from "../../utils/format";

const emptyValues = {
  book: "",
  chapter: "",
  title: "",
  url: "",
  trackNumber: 1,
  sortOrder: 0,
  status: "draft",
};

const loadLookups = async () => {
  const [books, chapters] = await Promise.all([
    bookService.list(),
    bookChapterService.list(),
  ]);

  return { books, chapters };
};

const fields = ({ form, books = [], chapters = [] }) => [
  {
    name: "book",
    label: "Book",
    type: "select",
    required: true,
    placeholder: "Select book",
    options: books.map((b) => ({ value: b._id, label: b.title })),
  },
  {
    name: "chapter",
    label: "Chapter (optional)",
    type: "select",
    placeholder: "Whole book audio",
    options: chapters
      .filter((c) => (c.book?._id || c.book) === form.book)
      .map((c) => ({ value: c._id, label: c.title })),
  },
  { name: "title", label: "Audio title", required: true },
  {
    name: "url",
    label: "Audio URL",
    type: "url",
    hint: "Paste a URL, or choose a file below to upload instead.",
  },
  { name: "trackNumber", label: "Track number", type: "number", half: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    half: true,
    options: ["draft", "published", "archived"],
  },
];

const columns = [
  {
    key: "title",
    header: "Track",
    render: (row) => (
      <div className="min-w-[12rem]">
        <p className="font-medium text-forest-900">{row.title}</p>
        <p className="text-xs text-slate-400">{row.book?.title || "—"}</p>
      </div>
    ),
  },
  {
    key: "chapter",
    header: "Chapter",
    sortable: false,
    render: (row) => row.chapter?.title || "Whole book",
  },
  {
    key: "trackNumber",
    header: "Track no.",
    render: (row) => row.trackNumber ?? "—",
  },
  {
    key: "status",
    header: "Status",
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: "createdAt",
    header: "Created",
    render: (row) => formatDate(row.createdAt),
  },
];

export default function BookAudio() {
  return (
    <BookCrudPage
      title="Book audio"
      singular="Audio track"
      description="Audio versions of books or single chapters, streamed by the website and mobile application."
      service={bookAudioService}
      columns={columns}
      searchKeys={["title"]}
      emptyValues={emptyValues}
      fields={fields}
      loadLookups={loadLookups}
      fileField={{
        label: "Audio file (optional)",
        accept: "audio/*",
        upload: bookAudioService.uploadAudio,
      }}
    />
  );
}
