import type { z, ZodObject } from 'zod'

interface ParamFormProps<Schema extends ZodObject<any>> {
  schema: Schema
  value: z.infer<Schema>
  onChange: (next: z.infer<Schema>) => void
}

export function ParamForm<S extends ZodObject<any>>({ schema, value, onChange }: ParamFormProps<S>) {
  const shape = schema.shape as Record<string, unknown>
  const keys = Object.keys(shape)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {keys.map((key) => (
        <Field
          key={key}
          name={key}
          field={shape[key]}
          value={(value as Record<string, unknown>)[key]}
          onChange={(v) => onChange({ ...value, [key]: v })}
        />
      ))}
    </div>
  )
}

function Field({
  name,
  field,
  value,
  onChange,
}: {
  name: string
  field: unknown
  value: unknown
  onChange: (v: unknown) => void
}) {
  const enumOptions = getEnumOptions(field)
  if (enumOptions) {
    return (
      <label style={rowStyle}>
        <span style={labelStyle}>{name}</span>
        <select
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        >
          {enumOptions.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </label>
    )
  }

  if (typeof value === 'number') {
    return (
      <label style={rowStyle}>
        <span style={labelStyle}>{name}</span>
        <input
          type="number"
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value)
            if (!Number.isNaN(n)) onChange(n)
          }}
          style={inputStyle}
        />
      </label>
    )
  }

  if (typeof value === 'boolean') {
    return (
      <label style={rowStyle}>
        <span style={labelStyle}>{name}</span>
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
      </label>
    )
  }

  if (typeof value === 'string') {
    return (
      <label style={rowStyle}>
        <span style={labelStyle}>{name}</span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        />
      </label>
    )
  }

  // Skip arrays, objects, nullish — no sensible form control.
  return null
}

function getEnumOptions(field: unknown): string[] | null {
  if (!field || typeof field !== 'object') return null
  const f = field as Record<string, any>
  const def = f._zod?.def ?? f._def
  if (!def) return null
  const type = def.type ?? (typeof def.typeName === 'string' ? def.typeName.replace(/^Zod/, '').toLowerCase() : undefined)
  if (type === 'enum') {
    if (def.entries && typeof def.entries === 'object') {
      return Object.values(def.entries) as string[]
    }
    if (Array.isArray(def.values)) return def.values as string[]
  }
  return null
}

const rowStyle = { display: 'flex', gap: 8, alignItems: 'center', fontSize: 12 } as const
const labelStyle = { width: 56, color: '#555' } as const
const inputStyle = {
  flex: 1,
  padding: '3px 6px',
  border: '1px solid #ccc',
  borderRadius: 4,
  fontSize: 12,
} as const
