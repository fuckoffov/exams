import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'

export function QuizReviewLink({ path, iconOnly = false }: { path: string; iconOnly?: boolean }) {
  const internal = !path.startsWith('https://')
  const label = internal ? 'Открыть разбор в лекции' : 'Открыть лекцию в СДО'
  const content = <><BookOpen size={iconOnly ? 19 : 16} aria-hidden="true" />{!iconOnly && label}</>
  const props = iconOnly ? { 'aria-label': label } : { className: 'button secondary' }
  return internal ? <Link {...props} to={path}>{content}</Link> :
    <a {...props} href={path} target="_blank" rel="noopener noreferrer">{content}</a>
}
