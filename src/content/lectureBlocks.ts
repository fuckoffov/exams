export function lectureBlocks(text: string) {
  return text.split(/\n\s*\n/).filter((value) => value.trim()).map((value, index) => {
    const lines = value.trim().split('\n')
    const first = lines[0].trim()
    const heading = first.length > 3 && first.length < 105 && !/[.;:!?{}=]$/.test(first) &&
      !/^[•\-]/.test(first) && (lines.length === 1 || lines[1].trim().length > 40)
    return { id: 'part-' + index, heading: heading ? first : '', text: (heading ? lines.slice(1).join('\n') : value).trim() }
  })
}

