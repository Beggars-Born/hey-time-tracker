import * as React from "react"
import { ResponsiveContainer, Tooltip, Legend } from "recharts"
import { cn } from "@/lib/utils"

// Chart config type
export type ChartConfig = {
  [key: string]: {
    label: string
    icon?: React.ComponentType<{ className?: string }>
    color?: string
    theme?: {
      light?: string
      dark?: string
    }
  }
}

// Context for sharing config
const ChartContext = React.createContext<ChartConfig | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) {
    throw new Error("useChart must be used within a ChartProvider")
  }
  return context
}

// Chart Container
interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  config: ChartConfig
}

const ChartContainer = React.forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ config, className, children, ...props }, ref) => {
    return (
      <ChartContext.Provider value={config}>
        <div
          ref={ref}
          className={cn(
            "w-full h-[400px]",
            className
          )}
          {...props}
        >
          <ResponsiveContainer width="100%" height="100%">
            {children as React.ReactElement}
          </ResponsiveContainer>
        </div>
      </ChartContext.Provider>
    )
  }
)
ChartContainer.displayName = "ChartContainer"

// Chart Tooltip
const ChartTooltip = Tooltip

// Chart Tooltip Content
interface ChartTooltipContentProps {
  active?: boolean
  payload?: Array<{
    name: string
    value: number
    dataKey: string
    payload: Record<string, unknown>
  }>
  label?: string
  hideLabel?: boolean
  hideIndicator?: boolean
  indicator?: "dot" | "line" | "dashed"
  labelKey?: string
  nameKey?: string
}

const ChartTooltipContent = React.forwardRef<
  HTMLDivElement,
  ChartTooltipContentProps
>(
  (
    { active, payload, label, hideLabel, hideIndicator, indicator = "dot", labelKey, nameKey },
    ref
  ) => {
    const config = useChart()

    if (!active || !payload?.length) {
      return null
    }

    return (
      <div
        ref={ref}
        className="rounded-lg border bg-background px-3 py-2 text-sm shadow-xl"
      >
        {!hideLabel && label && (
          <div className="font-medium mb-1">
            {labelKey && payload[0]?.payload[labelKey]
              ? String(payload[0].payload[labelKey])
              : label}
          </div>
        )}
        <div className="flex flex-col gap-1">
          {payload.map((item, index) => {
            const key = item.dataKey || item.name
            const configItem = config[key]
            const displayName = nameKey && item.payload[nameKey]
              ? String(item.payload[nameKey])
              : configItem?.label || item.name

            return (
              <div key={index} className="flex items-center gap-2">
                {!hideIndicator && (
                  <span
                    className={cn(
                      "flex shrink-0",
                      indicator === "dot" && "h-2 w-2 rounded-full",
                      indicator === "line" && "h-0.5 w-2",
                      indicator === "dashed" && "h-0.5 w-2 border-t border-dashed"
                    )}
                    style={{
                      backgroundColor: configItem?.color || "#8884d8",
                    }}
                  />
                )}
                <span className="text-muted-foreground">{displayName}</span>
                <span className="font-medium ml-auto">
                  {typeof item.value === "number" ? item.value.toFixed(2) : item.value}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
)
ChartTooltipContent.displayName = "ChartTooltipContent"

// Chart Legend
const ChartLegend = Legend

// Chart Legend Content
interface ChartLegendContentProps {
  payload?: Array<{
    value: string
    color?: string
    dataKey?: string
    payload?: Record<string, unknown>
  }>
  nameKey?: string
  className?: string
}

const ChartLegendContent = React.forwardRef<
  HTMLDivElement,
  ChartLegendContentProps
>(({ payload, nameKey, className }, ref) => {
  const config = useChart()

  if (!payload?.length) {
    return null
  }

  return (
    <div ref={ref} className={cn("flex items-center justify-center gap-4 flex-wrap", className)}>
      {payload.map((item, index) => {
        const key = item.dataKey || item.value
        const configItem = config[key]
        const displayName = nameKey && item.payload?.[nameKey]
          ? String(item.payload[nameKey])
          : configItem?.label || item.value

        return (
          <div key={index} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: configItem?.color || item.color || "#8884d8",
              }}
            />
            <span className="text-sm text-muted-foreground">{displayName}</span>
          </div>
        )
      })}
    </div>
  )
})
ChartLegendContent.displayName = "ChartLegendContent"

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  useChart,
}
