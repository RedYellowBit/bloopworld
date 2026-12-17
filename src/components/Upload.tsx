import { useRef, useState } from 'react'
import { UploadCloud } from 'lucide-react'
import { accepted } from '../tools/process'
import type { Tool } from '../tools/registry'

export function Upload({
  tool,
  onFiles,
  disabled,
}: {
  tool: Tool
  onFiles: (files: File[]) => void
  disabled: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <>
      <input
        hidden
        type="file"
        ref={input}
        multiple={tool.many}
        accept={accepted(tool)}
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files])
          e.target.value = ''
        }}
      />
      <button
        className={'drop' + (over ? ' over' : '')}
        disabled={disabled}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (!disabled) onFiles([...e.dataTransfer.files])
        }}
      >
        <UploadCloud />
        <span>Choose {tool.many ? 'files' : 'a file'} or drop here</span>
        <em>
          {accepted(tool).replaceAll(',', ' · ')} · 50 MB total
          {tool.many ? ' · up to 30 files' : ''}
        </em>
        <em>
          {tool.input === 'image'
            ? 'Still images · Up to 24 MP each'
            : 'Unlocked PDFs · Up to 300 pages'}
        </em>
      </button>
    </>
  )
}
