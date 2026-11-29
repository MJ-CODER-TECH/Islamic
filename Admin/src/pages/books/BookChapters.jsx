import BookCrudPage from "./BookCrudPage";
import Badge from "../../components/common/Badge";
import { bookService, bookChapterService } from "../../services/booksService";
import { formatDate } from "../../utils/format";

const emptyValues = {
  book: "",
  chapterNumber: 1,
  title: "",
  description: "",
  pageStart: 1,
  pageEnd: 1,
  isFree: false,
  isPublished: true,
  sortOrder: 0,
};

const loadLookups = async () => ({ books: await bookService.list() });

const fields = ({ books = [] }) => [
  {
    name: "book",
    label: "Book",
    type: "select",
    required: true,
    placeholder: "Select book",
    options: books.map((b) => ({ value: b._id, label: b.title })),
  },
  { name: "title", label: "Chapter title", required: true },
  { name: "description", label: "Description", type: "textarea" },
  {
    name: "chapterNumber",
    label: "Chapter number",
    type: "number",
    required: true,
    half: true,
  },
  { name: "sortOrder", label: "Sort order", type: "number", half: true },
  { name: "pageStart", label: "Page start", type: "number", half: true },
  { name: "pageEnd", label: "Page end", type: "number", half: true },
  { name: "isFree", label: "Free chapter", type: "checkbox" },
  { name: "isPublished", label: "Published", type: "checkbox" },
];

const columns = [
  {
    key: "title",
    header: "Chapter",
    render: (row) => (
      <div className="min-w-[12rem]">
        <p className="font-medium text-forest-900">{row.title}</p>
        <p className="text-xs text-slate-400">{row.book?.title || "—"}</p>
      </div>
    ),
  },
  {
    key: "chapterNumber",
    header: "No.",
    render: (row) => row.chapterNumber ?? "—",
  },
  {
    key: "pages",
    header: "Pages",
    sortable: false,
    render: (row) => `${row.pageStart ?? "—"} – ${row.pageEnd ?? "—"}`,
  },
  {
    key: "isFree",
    header: "Access",
    render: (row) => (
      <Badge tone={row.isFree ? "green" : "slate"}>
        {row.isFree ? "Free" : "Locked"}
      </Badge>
    ),
  },
  {
    key: "isPublished",
    header: "Status",
    render: (row) => (
      <Badge tone={row.isPublished ? "green" : "slate"}>
        {row.isPublished ? "Published" : "Draft"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "Created",
    render: (row) => formatDate(row.createdAt),
  },
];

export default function BookChapters() {
  return (
    <BookCrudPage
      title="Book chapters"
      singular="Chapter"
      description="Split each book into chapters with page ranges and free or locked access."
      service={bookChapterService}
      columns={columns}
      searchKeys={["title", "description"]}
      emptyValues={emptyValues}
      fields={fields}
      loadLookups={loadLookups}
    />
  );
}
