import { useEffect, useLayoutEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language'
import { xml } from '@codemirror/lang-xml'
import { csharp } from '@codemirror/legacy-modes/mode/clike'
import { csharpAutocomplete } from './completions'
import { tags } from '@lezer/highlight'

const csharpLanguage = StreamLanguage.define(csharp)
const xmlLanguage = xml()
const highlight = syntaxHighlighting(HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.tagName], color: 'var(--accent)' },
  { tag: [tags.string, tags.attributeValue], color: 'var(--success)' },
  { tag: [tags.number, tags.bool, tags.typeName, tags.attributeName], color: 'var(--blue)' },
  { tag: [tags.comment, tags.meta], color: 'var(--muted)' },
]))

export function CodeEditor({ label, value, language, onChange, readOnly = false }: {
  label: string
  value: string
  language: 'csharp' | 'xml'
  readOnly?: boolean
  onChange: (value: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const initialValue = useRef(value)
  const update = useRef(onChange)
  useLayoutEffect(() => { update.current = onChange }, [onChange])

  useEffect(() => {
    if (!host.current) return
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initialValue.current,
        extensions: [
          basicSetup,
          language === 'xml' ? xmlLanguage : csharpLanguage,
          highlight,
          ...(language === "csharp" && !readOnly ? [csharpAutocomplete] : []),
          EditorState.readOnly.of(readOnly),
          EditorView.editable.of(!readOnly),
          EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', ...(readOnly ? { tabindex: '0' } : {}) }),
          EditorView.updateListener.of((change) => {
            if (change.docChanged) update.current(change.state.doc.toString())
          }),
        ],
      }),
    })
    return () => { editor.destroy() }
  }, [label, language, readOnly])

  return <div ref={host} className="lab-editor" />
}
