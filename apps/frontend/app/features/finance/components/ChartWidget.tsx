import * as React from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { cn } from "../../../lib/utils"

interface ChartWidgetProps {
  title: string
  subtitle?: string
  data: any[]
  dataKey: string
  nameKey: string
  className?: string
}

export function ChartWidget({ title, subtitle, data, dataKey, nameKey, className }: ChartWidgetProps) {
  // Theme colors from linear style
  const barColor = "#5E6AD2" 
  const hoverColor = "#6872D9"

  return (
    <div className={cn("rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.05] to-white/[0.01] p-6 shadow-card", className)}>
      <div className="mb-6">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
        {subtitle && <p className="text-sm text-foreground-muted">{subtitle}</p>}
      </div>
      
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
            <XAxis 
              dataKey={nameKey} 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: "#8A8F98", fontSize: 12 }} 
              dy={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: "#8A8F98", fontSize: 12 }}
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.02)' }}
              contentStyle={{ 
                backgroundColor: '#0a0a0c', 
                border: '1px solid rgba(255,255,255,0.1)', 
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
              }}
              itemStyle={{ color: '#EDEDEF', fontWeight: 500 }}
              labelStyle={{ color: '#8A8F98', marginBottom: '4px' }}
            />
            <Bar dataKey={dataKey} radius={[4, 4, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={barColor} className="transition-all duration-300 hover:fill-accent-bright hover:opacity-90 cursor-pointer" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
