"use client";

import { useRef, type KeyboardEvent } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import Bold from "@tiptap/extension-bold";
import Italic from "@tiptap/extension-italic";
import Underline from "@tiptap/extension-underline";
import Strike from "@tiptap/extension-strike";
import Heading from "@tiptap/extension-heading";
import HardBreak from "@tiptap/extension-hard-break";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import "./editor.css";

/**
 * Editor de «Sobre el puesto» (PRD §6.3, «Editor de descripción»). Se carga SOLO en el formulario
 * de publicación, con import dinámico (next/dynamic), así no suma peso a ninguna otra página.
 *
 * - Extensiones mínimas: solo producen p, h3, b, i, u, s, ul, ol, li y br (sin enlaces, imágenes,
 *   código ni atributos). El servidor igual sanea SIEMPRE con @vm/validacion (sanearHtml): el
 *   editor no es la barrera de seguridad.
 * - Pegar inserta solo texto plano; arrastrar y soltar está bloqueado.
 * - Barra de formato accesible: role="toolbar", una sola parada de tabulación y flechas para
 *   moverse (patrón ARIA), botones con nombre en castellano y aria-pressed, 44 px de alto.
 */

export interface PropsEditor {
  id: string;
  etiquetaId: string;
  valorInicial: string;
  placeholder: string;
  invalido?: boolean;
  descritoPor?: string;
  onCambio: (html: string) => void;
}

const BOTONES: {
  clave: string;
  etiqueta: string;
  texto: string;
  estilo?: React.CSSProperties;
  activo: (e: Editor) => boolean;
  accion: (e: Editor) => void;
}[] = [
  {
    clave: "p",
    etiqueta: "Texto normal",
    texto: "Normal",
    activo: (e) => e.isActive("paragraph") && !e.isActive("bulletList") && !e.isActive("orderedList"),
    accion: (e) => e.chain().focus().setParagraph().run(),
  },
  {
    clave: "h3",
    etiqueta: "Título",
    texto: "Título",
    activo: (e) => e.isActive("heading", { level: 3 }),
    accion: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  { clave: "b", etiqueta: "Negrita", texto: "B", estilo: { fontWeight: 800 }, activo: (e) => e.isActive("bold"), accion: (e) => e.chain().focus().toggleBold().run() },
  { clave: "i", etiqueta: "Cursiva", texto: "I", estilo: { fontStyle: "italic" }, activo: (e) => e.isActive("italic"), accion: (e) => e.chain().focus().toggleItalic().run() },
  { clave: "u", etiqueta: "Subrayado", texto: "U", estilo: { textDecoration: "underline" }, activo: (e) => e.isActive("underline"), accion: (e) => e.chain().focus().toggleUnderline().run() },
  { clave: "s", etiqueta: "Tachado", texto: "S", estilo: { textDecoration: "line-through" }, activo: (e) => e.isActive("strike"), accion: (e) => e.chain().focus().toggleStrike().run() },
  { clave: "ul", etiqueta: "Lista con viñetas", texto: "• Lista", activo: (e) => e.isActive("bulletList"), accion: (e) => e.chain().focus().toggleBulletList().run() },
  { clave: "ol", etiqueta: "Lista numerada", texto: "1. Lista", activo: (e) => e.isActive("orderedList"), accion: (e) => e.chain().focus().toggleOrderedList().run() },
  {
    clave: "x",
    etiqueta: "Quitar formato",
    texto: "Quitar formato",
    activo: () => false,
    accion: (e) => e.chain().focus().unsetAllMarks().clearNodes().run(),
  },
];

export default function EditorDescripcion(p: PropsEditor) {
  const barra = useRef<HTMLDivElement>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      Document,
      Paragraph,
      Text,
      Bold,
      Italic,
      Underline,
      Strike,
      Heading.configure({ levels: [3] }),
      HardBreak,
      BulletList,
      OrderedList,
      ListItem,
      UndoRedo,
      Placeholder.configure({ placeholder: p.placeholder }),
    ],
    content: p.valorInicial || "",
    editorProps: {
      attributes: {
        id: p.id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": p.etiquetaId,
        ...(p.descritoPor ? { "aria-describedby": p.descritoPor } : {}),
        ...(p.invalido ? { "aria-invalid": "true" } : {}),
        class: "vm-editor__area",
        spellcheck: "true",
        lang: "es",
      },
      // Pegar: solo texto plano (sin estilos, imágenes ni enlaces).
      handlePaste: (view, evento) => {
        const texto = evento.clipboardData?.getData("text/plain") ?? "";
        evento.preventDefault();
        if (texto) view.dispatch(view.state.tr.insertText(texto));
        return true;
      },
      handleDrop: () => true,
    },
    onUpdate: ({ editor: e }) => p.onCambio(e.isEmpty ? "" : e.getHTML()),
  });

  const activos = useEditorState({
    editor,
    selector: ({ editor: e }) => (e ? BOTONES.map((b) => b.activo(e)) : BOTONES.map(() => false)),
  });

  // Barra: una sola parada de tabulación; flechas, Inicio y Fin mueven el foco entre botones.
  function teclas(ev: KeyboardEvent<HTMLDivElement>) {
    const botones = [...(barra.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = botones.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    let j = i;
    if (ev.key === "ArrowRight") j = (i + 1) % botones.length;
    else if (ev.key === "ArrowLeft") j = (i - 1 + botones.length) % botones.length;
    else if (ev.key === "Home") j = 0;
    else if (ev.key === "End") j = botones.length - 1;
    else return;
    ev.preventDefault();
    botones.forEach((b, k) => (b.tabIndex = k === j ? 0 : -1));
    botones[j]!.focus();
  }

  return (
    <div className={`vm-editor${p.invalido ? " vm-editor--invalido" : ""}`}>
      <div
        ref={barra}
        role="toolbar"
        aria-label="Formato de la descripción"
        aria-controls={p.id}
        className="vm-editor__barra"
        onKeyDown={teclas}
      >
        {BOTONES.map((b, k) => (
          <button
            key={b.clave}
            type="button"
            tabIndex={k === 0 ? 0 : -1}
            aria-label={b.etiqueta}
            title={b.etiqueta}
            aria-pressed={b.clave === "x" ? undefined : (activos?.[k] ?? false)}
            disabled={!editor}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor && b.accion(editor)}
            className="vm-editor__boton"
            style={b.estilo}
          >
            <span aria-hidden="true">{b.texto}</span>
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
