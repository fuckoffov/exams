import { Braces, GitBranch, Check, ArrowRight } from 'lucide-react'
import type { Subject } from '../content/schema'

export function TaskPreview({ subject, label }: { subject: Subject; label?: string }) {
  return <div className={'task-preview preview-' + subject} aria-hidden="true">
    {subject === 'oaip' ? <><div className="preview-file"><Braces size={16} /> Program.cs</div>
      <code><span>Console</span>.WriteLine(<b>"{label ?? 'Начнём?'}"</b>);</code><div className="preview-output"><ArrowRight size={14} /> {label ?? 'Начнём?'}</div></> :
      <><div className="preview-file"><GitBranch size={16} /> Модель процесса</div><div className="preview-process"><span>Заявка</span><ArrowRight size={16}/><strong>Обработать</strong><ArrowRight size={16}/><Check size={19}/></div></>}
  </div>
}
