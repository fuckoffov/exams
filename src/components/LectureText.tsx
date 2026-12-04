import { Fragment } from 'react'

import { lectureBlocks } from '../content/lectureBlocks'

export function LectureText({ text }: { text: string }) {
  return <>{lectureBlocks(text).map((block) => <Fragment key={block.id}>
    {block.heading && <h2 id={block.id}>{block.heading}</h2>}
    {block.text.split(/\n(?=[•])/).map((paragraph, index) => {
      const code = /Console\.|^\s*(public |private |static |class |if\s*\(|for\s*\()/m.test(paragraph)
      return code ? <pre className="lecture-code" key={index}><code>{paragraph}</code></pre> :
        <p key={index}>{paragraph.replace(/\s*\n\s*/g, ' ')}</p>
    })}
  </Fragment>)}</>
}
