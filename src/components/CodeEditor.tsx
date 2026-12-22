import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { sql, SQLite } from '@codemirror/lang-sql';
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { EditorState, type Extension } from '@codemirror/state';
import { drawSelection, EditorView, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { tags as t } from '@lezer/highlight';
import { useEffect, useRef } from 'react';
import type { LabLang } from '../lab/types';

/** Same palette as the read-only code blocks (`.tok-*` in index.css). */
const colors = HighlightStyle.define([
  { tag: [t.comment], color: 'oklch(66% 0.03 244)', fontStyle: 'italic' },
  { tag: [t.string, t.special(t.string)], color: 'oklch(85% 0.1 165)' },
  { tag: [t.keyword, t.operatorKeyword], color: 'oklch(80% 0.1 262)' },
  { tag: [t.number], color: 'oklch(84% 0.1 70)' },
  { tag: [t.typeName, t.className], color: 'oklch(85% 0.095 215)' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'oklch(80% 0.1 245)' },
  { tag: [t.propertyName], color: 'oklch(84% 0.08 300)' },
  { tag: [t.bool, t.null, t.self], color: 'oklch(78% 0.12 20)' },
]);

const LANGS: Record<LabLang, () => Extension> = {
  javascript: () => javascript(),
  python: () => python(),
  java: () => java(),
  sql: () => sql({ dialect: SQLite, upperCaseKeywords: true }),
};

/** Hard-to-reach characters on a phone keyboard. */
const KEYS: Record<LabLang, string[]> = {
  javascript: ['  ', '{', '}', '(', ')', '[', ']', '=>', '=', ';', "'", '<', '>', '!'],
  python: ['    ', ':', '(', ')', '[', ']', '{', '}', '=', '"', '_', '<', '>', '#'],
  java: ['  ', '{', '}', '(', ')', '[', ']', '<', '>', ';', '=', '"', '.', '->', '!'],
  sql: ['  ', '(', ')', ',', '*', "'", '=', '<', '>', ';', '_', '.'],
};

interface Props {
  lang: LabLang;
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  label: string;
}

export function CodeEditor({ lang, value, onChange, onRun, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latest = useRef({ value, onChange, onRun });
  useEffect(() => {
    latest.current = { value, onChange, onRun };
  });

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          lineNumbers(), history(), drawSelection(), highlightActiveLine(), bracketMatching(), closeBrackets(), indentOnInput(),
          indentUnit.of(lang === 'python' ? '    ' : '  '),
          syntaxHighlighting(colors), LANGS[lang](),
          keymap.of([
            { key: 'Mod-Enter', run: () => (latest.current.onRun(), true) },
            ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab,
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) latest.current.onChange(update.state.doc.toString());
          }),
          EditorView.contentAttributes.of({ 'aria-label': `${label}. Tab מזיח שורה; כדי לצאת מהעורך לחץ Escape ואז Tab`, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
          EditorView.theme({}, { dark: true }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
  }, [lang, label]);

  useEffect(() => {
    const editor = view.current;
    // External changes only: applying a fix, undo or reset.
    if (editor && editor.state.doc.toString() !== value) editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value]);

  const insert = (text: string) => {
    const editor = view.current;
    if (!editor) return;
    editor.dispatch(editor.state.replaceSelection(text));
    editor.focus();
  };

  return (
    <div dir="ltr" className="lab-editor code-surface">
      <div ref={host} />
      <div className="lab-keys" role="group" aria-label="תווים להקלדה">
        {KEYS[lang].map((key) => (
          // Keeping focus in the editor stops the phone keyboard from closing.
          <button key={key} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => insert(key)} aria-label={key.trim() ? key : 'הזחה'}>
            {key.trim() || '⇥'}
          </button>
        ))}
      </div>
    </div>
  );
}
