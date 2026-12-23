"use client";

import { useEffect, useRef } from "react";
import type QuillType from "quill";
import "quill/dist/quill.snow.css";

interface QuillEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

const TOOLBAR_OPTIONS = [
  [{ header: [2, 3, false] }],
  [{ size: ["small", false, "large", "huge"] }],
  ["bold", "italic", "underline", "strike"],
  [{ list: "ordered" }, { list: "bullet" }],
  ["blockquote", "link"],
  [{ align: [] }],
  ["clean"],
];

export function QuillEditor({
  value,
  onChange,
  placeholder = "유익한 성인 지식과 칼럼 내용을 작성해 주세요.",
}: QuillEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const quillRef = useRef<QuillType | null>(null);
  const onChangeRef = useRef(onChange);
  const lastHtmlRef = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let mounted = true;
    const container = containerRef.current;
    if (!container) return;

    // Clear container in case of React StrictMode double mount
    container.innerHTML = "";
    const editorHost = document.createElement("div");
    container.appendChild(editorHost);

    import("quill").then(({ default: Quill }) => {
      if (!mounted) return;
      const quill = new Quill(editorHost, {
        theme: "snow",
        placeholder,
        modules: {
          toolbar: TOOLBAR_OPTIONS,
        },
      });

      if (value) {
        quill.clipboard.dangerouslyPasteHTML(value);
      }
      lastHtmlRef.current = quill.root.innerHTML;

      quill.on("text-change", () => {
        const html = quill.root.innerHTML;
        lastHtmlRef.current = html;
        onChangeRef.current(html === "<p><br></p>" ? "" : html);
      });

      quillRef.current = quill;
    });

    return () => {
      mounted = false;
      quillRef.current = null;
      if (container) {
        container.innerHTML = "";
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const quill = quillRef.current;
    if (!quill) return;
    if (value !== lastHtmlRef.current && value !== (quill.root.innerHTML === "<p><br></p>" ? "" : quill.root.innerHTML)) {
      const sel = quill.getSelection();
      quill.clipboard.dangerouslyPasteHTML(value || "");
      lastHtmlRef.current = quill.root.innerHTML;
      if (sel) {
        quill.setSelection(sel);
      }
    }
  }, [value]);

  return (
    <div className="bam-quill-wrapper">
      <div ref={containerRef} />
    </div>
  );
}
