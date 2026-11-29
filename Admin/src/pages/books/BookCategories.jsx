import BookCrudPage from "./BookCrudPage";
import Badge from "../../components/common/Badge";
import { bookCategoryService } from "../../services/booksService";
import { formatDate } from "../../utils/format";

const emptyValues = {
  name: "",
  slug: "",
  description: "",
  sortOrder: 0,
  isActive: true,
};

const fields = () => [
  { name: "name", label: "Category name", required: true },
  { name: "slug", label: "Slug", required: true },
  { name: "description", label: "Description", type: "textarea" },
  { name: "sortOrder", label: "Sort order", type: "number" },
  { name: "isActive", label: "Active category", type: "checkbox" },
];

const columns = [
  {
    key: "name",
    header: "Category",
    render: (row) => (
      <div className="min-w-[12rem]">
        <p className="font-medium text-forest-900">{row.name}</p>
        <p className="text-xs text-slate-400">{row.slug || "—"}</p>
      </div>
    ),
  },
  {
    key: "description",
    header: "Description",
    sortable: false,
    render: (row) => row.description || "—",
  },
  { key: "sortOrder", header: "Order", render: (row) => row.sortOrder ?? 0 },
  {
    key: "isActive",
    header: "Status",
    render: (row) => (
      <Badge tone={row.isActive ? "green" : "slate"}>
        {row.isActive ? "Active" : "Inactive"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "Created",
    render: (row) => formatDate(row.createdAt),
  },
];

export default function BookCategories() {
  return (
    <BookCrudPage
      title="Book categories"
      singular="Category"
      description="Group books into categories shown on the website and mobile application."
      service={bookCategoryService}
      columns={columns}
      searchKeys={["name", "slug", "description"]}
      emptyValues={emptyValues}
      fields={fields}
    />
  );
}
