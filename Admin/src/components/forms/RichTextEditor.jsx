import { useEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link2,
  Image as ImageIcon,
  Undo2,
  Redo2,
  Pilcrow,
} from "lucide-react";
import { Field } from "./FormControls";

/**
 * Dependency-free rich text editor built on contentEditable.
 * Emits HTML — the same HTML body is consumed by the website and the mobile app.
 */
export function RichTextEditor({ label, value = "", onChange, error, hint, placeholder = "Write the article…" }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || "";
  }, [value]);

  const exec = (command, arg) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    onChange?.(ref.current?.innerHTML || "");
  };

  const tools = [
    { icon: Bold, label: "Bold", run: () => exec("bold") },
    { icon: Italic, label: "Italic", run: () => exec("italic") },
    { icon: Pilcrow, label: "Paragraph", run: () => exec("formatBlock", "<p>") },
    { icon: Heading2, label: "Heading 2", run: () => exec("formatBlock", "<h2>") },
    { icon: Heading3, label: "Heading 3", run: () => exec("formatBlock", "<h3>") },
    { icon: List, label: "Bullet list", run: () => exec("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", run: () => exec("insertOrderedList") },
    {
      icon: Link2,
      label: "Insert link",
      run: () => {
        const url = window.prompt("Enter URL");
        if (url) exec("createLink", url);
      },
    },
    {
      icon: ImageIcon,
      label: "Insert image URL",
      run: () => {
        const url = window.prompt("Enter image URL");
        if (url) exec("insertImage", url);
      },
    },
    { icon: Undo2, label: "Undo", run: () => exec("undo") },
    { icon: Redo2, label: "Redo", run: () => exec("redo") },
  ];

  return (
    <Field label={label} error={error} hint={hint}>
      <div className="overflow-hidden rounded-lg border border-slate-200 focus-within:border-emerald-deep focus-within:ring-2 focus-within:ring-emerald-deep/15">
        <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-100 bg-ivory/70 px-1.5 py-1.5" role="toolbar" aria-label="Text formatting">
          {tools.map(({ icon: Icon, label: l, run }) => (
            <button
              key={l}
              type="button"
              title={l}
              aria-label={l}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
              className="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-emerald-deep"
            >
              <Icon size={15} />
            </button>
          ))}
        </div>
        <div
          ref={ref}
          contentEditable
          role="textbox"
          aria-multiline="true"
          aria-label={label || "Rich text editor"}
          data-placeholder={placeholder}
          onInput={(e) => onChange?.(e.currentTarget.innerHTML)}
          className="rte-content min-h-[220px] bg-white px-4 py-3 text-sm leading-relaxed text-forest-900 outline-none"
          suppressContentEditableWarning
        />
      </div>
    </Field>
  );
}

export default RichTextEditor;
