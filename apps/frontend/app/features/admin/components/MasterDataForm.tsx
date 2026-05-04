import * as React from "react"
import { Input } from "../../../components/ui/Input"
import { FormField } from "../../../components/ui/FormField"
import { Button } from "../../../components/ui/Button"
import { ToggleSwitch } from "../../../components/ui/ToggleSwitch"

interface MasterDataFormProps {
  title: string
  fields: {
    name: string
    label: string
    type: 'text' | 'number' | 'select' | 'toggle'
    placeholder?: string
    options?: { label: string, value: string }[]
  }[]
  initialData?: any
  onSubmit: (data: any) => void
  onCancel: () => void
  isSubmitting: boolean
}

export function MasterDataForm({ title, fields, initialData, onSubmit, onCancel, isSubmitting }: MasterDataFormProps) {
  const [formData, setFormData] = React.useState<Record<string, any>>(initialData || {})

  const handleChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-[#0a0a0c] shadow-card flex flex-col h-full animate-in slide-in-from-right-4 duration-300">
      <div className="px-6 py-4 border-b border-white/[0.06] bg-white/[0.02]">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
      </div>
      
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5 flex-1">
        {fields.map(field => (
          <div key={field.name}>
            {field.type === 'toggle' ? (
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground-muted">{field.label}</label>
                <ToggleSwitch 
                  checked={!!formData[field.name]} 
                  onChange={(val) => handleChange(field.name, val)} 
                />
              </div>
            ) : (
              <FormField label={field.label} required>
                {field.type === 'select' ? (
                  <select 
                    className="flex h-10 w-full rounded-lg border border-white/10 bg-[#0F0F12] px-3 py-2 text-sm text-gray-100 focus-visible:outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/50"
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    required
                  >
                    <option value="" disabled>Select...</option>
                    {field.options?.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                ) : (
                  <Input 
                    type={field.type} 
                    placeholder={field.placeholder} 
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    required
                  />
                )}
              </FormField>
            )}
          </div>
        ))}

        <div className="mt-auto pt-6 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{initialData ? 'Update' : 'Create'}</Button>
        </div>
      </form>
    </div>
  )
}
