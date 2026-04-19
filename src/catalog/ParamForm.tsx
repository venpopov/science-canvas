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
          value={(value as Record<string, unknown>)[key]}
          onChange={(v) => onChange({ ...value, [key]: v })}
        />
      ))}
    </div>
  )
}

function Field({
  name,
  value,
  onChange,
}: {
  name: string
  value: unknown
  onChange: (v: unknown) => void
}) {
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

  return (
    <label style={rowStyle}>
      <span style={labelStyle}>{name}</span>
      <input
        type="text"
        value={value == null ? '' : String(value)}
        onChange={(e) => onChange(e.target.value)}
        style={inputStyle}
      />
    </label>
  )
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
