import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, GitBranch, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { MuscleGroup } from '@/lib/utils/optimization';

const RECOVERY_CONFLICTS: Record<string, string[]> = {
  chest: ['shoulders', 'triceps'],
  back: ['biceps'],
  shoulders: ['chest', 'triceps'],
  biceps: ['back'],
  triceps: ['chest', 'shoulders'],
  quadriceps: ['hamstrings', 'glutes'],
  hamstrings: ['quadriceps', 'glutes'],
  glutes: ['quadriceps', 'hamstrings'],
  core: [],
  calves: [],
  forearms: [],
};

const DAY_COLORS = [
  { bg: 'bg-red-500', text: 'text-white', name: 'Monday' },
  { bg: 'bg-orange-500', text: 'text-white', name: 'Tuesday' },
  { bg: 'bg-yellow-500', text: 'text-black', name: 'Wednesday' },
  { bg: 'bg-green-500', text: 'text-white', name: 'Thursday' },
  { bg: 'bg-blue-500', text: 'text-white', name: 'Friday' },
  { bg: 'bg-indigo-500', text: 'text-white', name: 'Saturday' },
  { bg: 'bg-purple-500', text: 'text-white', name: 'Sunday' },
];

interface GraphColoringVisualizerProps {
  selectedMuscles: MuscleGroup[];
  weeklySchedule: {
    chromaticNumber: number;
    backtrackAttempts: number;
    conflicts: [string, string][];
    days: Array<{
      dayNumber: number;
      dayName: string;
      muscleGroups: MuscleGroup[];
      isRestDay: boolean;
      exercises: string[];
    }>;
  } | null;
}

interface MuscleNode {
  id: string;
  name: string;
  x: number;
  y: number;
  assignedDay: number | null;
  conflicts: string[];
}

interface ConflictEdge {
  from: string;
  to: string;
}

function buildGraphData(muscles: MuscleGroup[], schedule: GraphColoringVisualizerProps['weeklySchedule']) {
  const nodes: MuscleNode[] = [];
  const edges: ConflictEdge[] = [];

  // Create nodes with positions arranged in a circle
  const totalMuscles = muscles.length;
  const radius = 40;
  const centerX = 50;
  const centerY = 50;

  muscles.forEach((muscle, index) => {
    // Circular arrangement
    const angle = (index / totalMuscles) * 2 * Math.PI - Math.PI / 2;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);

    // Find which day this muscle is assigned to
    let assignedDay: number | null = null;
    if (schedule) {
      for (let d = 0; d < schedule.days.length; d++) {
        if (schedule.days[d].muscleGroups.some(mg => mg.id === muscle.id)) {
          assignedDay = d;
          break;
        }
      }
    }

    nodes.push({
      id: muscle.id,
      name: muscle.name,
      x,
      y,
      assignedDay,
      conflicts: RECOVERY_CONFLICTS[muscle.id] || [],
    });
  });

  // Create edges for conflicts
  const addedEdges = new Set<string>();
  muscles.forEach(muscle => {
    const conflicts = RECOVERY_CONFLICTS[muscle.id] || [];
    conflicts.forEach(conflictId => {
      if (muscles.some(m => m.id === conflictId)) {
        const edgeKey = [muscle.id, conflictId].sort().join('-');
        if (!addedEdges.has(edgeKey)) {
          addedEdges.add(edgeKey);
          edges.push({ from: muscle.id, to: conflictId });
        }
      }
    });
  });

  return { nodes, edges };
}

// Generate SVG path for a curved line between two points
function generateEdgePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curvature: number = 0.3
): string {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const perpX = -dy * curvature;
  const perpY = dx * curvature;
  const ctrlX = midX + perpX;
  const ctrlY = midY + perpY;
  return `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`;
}

export function GraphColoringVisualizer({
  selectedMuscles,
  weeklySchedule,
}: GraphColoringVisualizerProps) {
  const [activeView, setActiveView] = useState<'graph' | 'matrix' | 'timeline'>('graph');

  const { nodes, edges } = buildGraphData(selectedMuscles, weeklySchedule);

  // Build adjacency matrix for display
  const muscleIds = selectedMuscles.map(m => m.id);
  const matrixSize = muscleIds.length;
  const matrix: boolean[][] = Array.from({ length: matrixSize }, () =>
    Array.from({ length: matrixSize }, () => false)
  );

  muscleIds.forEach((id, i) => {
    muscleIds.forEach((otherId, j) => {
      if (i !== j) {
        const conflicts = RECOVERY_CONFLICTS[id] || [];
        matrix[i][j] = conflicts.includes(otherId);
      }
    });
  });

  // Get day assignments for timeline
  const dayAssignments: Map<number, string[]> = new Map();
  if (weeklySchedule) {
    weeklySchedule.days.forEach((day, index) => {
      if (!day.isRestDay && day.muscleGroups.length > 0) {
        dayAssignments.set(index, day.muscleGroups.map(m => m.id));
      }
    });
  }

  if (selectedMuscles.length === 0) {
    return (
      <Card className="text-sm">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Graph Coloring
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <GitBranch className="h-10 w-10 mb-3 opacity-50" />
            <p className="text-base">No muscle groups selected</p>
            <p className="text-sm mt-1">Select muscle groups above to visualize</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="text-lg">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Graph Coloring
            </CardTitle>
            <CardDescription className="text-sm mt-0.5">
              Welsh-Powell algorithm visualization
            </CardDescription>
          </div>
          {weeklySchedule && (
            <div className="flex gap-2">
              <Badge variant="outline" className="text-xs px-2 py-0.5">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Chromatic: {weeklySchedule.chromaticNumber}
              </Badge>
              {weeklySchedule.backtrackAttempts > 0 && (
                <Badge variant="outline" className="text-xs px-2 py-0.5 border-amber-300 text-amber-700">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  {weeklySchedule.backtrackAttempts}
                </Badge>
              )}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0">
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as any)}>
          <TabsList className="mb-4 gap-2">
            <TabsTrigger value="graph" className="text-sm px-3 py-1.5">
              <GitBranch className="h-4 w-4 mr-1" />
              Conflict Graph
            </TabsTrigger>
            <TabsTrigger value="matrix" className="text-sm px-3 py-1.5">
              <BarChart3 className="h-4 w-4 mr-1" />
              Adjacency Matrix
            </TabsTrigger>
            <TabsTrigger value="timeline" className="text-sm px-3 py-1.5">
              <BarChart3 className="h-4 w-4 mr-1" />
              Day Timeline
            </TabsTrigger>
          </TabsList>

          {/* GRAPH VIEW */}
          <TabsContent value="graph">
            <div className="relative bg-muted/30 rounded-xl p-4">
              <div className="flex flex-wrap items-center gap-4 mb-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-red-500" />
                  <span>Heavy Day</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-blue-500" />
                  <span>Moderate Day</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-gray-300" />
                  <span>No Assignment</span>
                </div>
                <Separator orientation="vertical" className="h-6" />
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-orange-400" />
                  <span>Conflict Edge</span>
                </div>
              </div>

              <div className="max-w-md mx-auto">
              <svg viewBox="0 0 100 100" className="w-full max-h-64">
                {/* Draw edges first (behind nodes) */}
                {edges.map((edge, i) => {
                  const fromNode = nodes.find(n => n.id === edge.from);
                  const toNode = nodes.find(n => n.id === edge.to);
                  if (!fromNode || !toNode) return null;

                  return (
                    <path
                      key={`edge-${i}`}
                      d={generateEdgePath(fromNode.x, fromNode.y, toNode.x, toNode.y, 0.2)}
                      fill="none"
                      stroke="orange"
                      strokeWidth="0.5"
                      strokeDasharray="1.5,1"
                      opacity="0.7"
                    />
                  );
                })}

                {/* Draw nodes */}
                {nodes.map(node => {
                  const dayColor = node.assignedDay !== null
                    ? DAY_COLORS[node.assignedDay]
                    : { bg: 'bg-gray-400', text: 'text-white' };

                  return (
                    <g key={node.id}>
                      {/* Outer ring for assigned day */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="4"
                        fill={dayColor.bg}
                        opacity="0.3"
                      />
                      {/* Main node */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="2.5"
                        fill={dayColor.bg}
                        stroke="white"
                        strokeWidth="0.3"
                      />
                      {/* Node label */}
                      <text
                        x={node.x}
                        y={node.y + 7}
                        textAnchor="middle"
                        fontSize="1.5"
                        fill="currentColor"
                        className="text-xs"
                      >
                        {node.name}
                      </text>
                      {/* Day indicator */}
                      {node.assignedDay !== null && (
                        <text
                          x={node.x + 3}
                          y={node.y - 3}
                          fontSize="1.5"
                          fill={dayColor.bg.replace('bg-', 'text-')}
                          fontWeight="bold"
                        >
                          {node.assignedDay + 1}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
              </div>

              {/* Legend */}
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {DAY_COLORS.slice(0, weeklySchedule?.chromaticNumber || 3).map((color, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded-full ${color.bg}`} />
                    <span className="text-sm">{color.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Conflict explanation */}
            <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200 text-sm">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold text-amber-900">How it works:</p>
                  <p className="text-amber-800 mt-0.5">Nodes = muscles, edges = conflicts. Colors = days assigned.</p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* MATRIX VIEW */}
          <TabsContent value="matrix">
            <div className="overflow-x-auto">
              <div className="inline-block min-w-full">
                <div className="grid gap-0.5" style={{ gridTemplateColumns: `auto repeat(${matrixSize}, 1fr)` }}>
                  {/* Header row */}
                  <div className="p-1" />
                  {muscleIds.map((id, i) => (
                    <div key={id} className="p-1 text-center text-xs font-semibold rotate-45 transform origin-center" style={{ height: '30px' }}>
                      {selectedMuscles[i]?.name}
                    </div>
                  ))}

                  {/* Matrix rows */}
                  {muscleIds.map((rowId, i) => (
                    <>
                      <div key={`label-${rowId}`} className="p-1 text-xs font-medium text-right pr-2">
                        {selectedMuscles[i]?.name}
                      </div>
                      {muscleIds.map((colId, j) => (
                        <div
                          key={`${rowId}-${colId}`}
                          className={`p-1 text-center transition-all text-xs ${
                            i === j
                              ? 'bg-gray-200'
                              : matrix[i][j]
                              ? 'bg-red-200 border border-red-400'
                              : 'bg-green-100 border border-green-300'
                          }`}
                        >
                          {i === j ? (
                            <span className="text-gray-400">-</span>
                          ) : matrix[i][j] ? (
                            <span className="text-red-600 font-bold">1</span>
                          ) : (
                            <span className="text-green-600">0</span>
                          )}
                        </div>
                      ))}
                    </>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-200 border border-red-400" />
                <span>Conflict (cannot be same day)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-100 border border-green-300" />
                <span>Compatible (can be same day)</span>
              </div>
            </div>
          </TabsContent>

          {/* TIMELINE VIEW */}
          <TabsContent value="timeline">
            <div className="space-y-4">
              {weeklySchedule ? (
                weeklySchedule.days.map((day, dayIndex) => (
                  <div key={day.dayNumber} className="flex items-center gap-4">
                    {/* Day label */}
                    <div className="w-24 shrink-0">
                      <Badge
                        variant={day.isRestDay ? 'secondary' : 'default'}
                        className={`text-sm px-3 py-1 ${
                          !day.isRestDay ? DAY_COLORS[dayIndex]?.bg : ''
                        } ${!day.isRestDay ? DAY_COLORS[dayIndex]?.text : ''}`}
                      >
                        {day.dayName}
                      </Badge>
                    </div>

                    {/* Progress bar */}
                    <div className="flex-1 h-10 bg-muted rounded-lg relative overflow-hidden">
                      {day.isRestDay ? (
                        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
                          Rest Day
                        </div>
                      ) : (
                        <>
                          {/* Muscle segments */}
                          <div className="absolute inset-0 flex">
                            {day.muscleGroups.map((mg) => {
                              const widthPercent = 100 / day.muscleGroups.length;
                              return (
                                <div
                                  key={mg.id}
                                  className={`h-full flex items-center justify-center text-xs font-medium text-white border-r border-white/30`}
                                  style={{
                                    width: `${widthPercent}%`,
                                    backgroundColor: getMuscleColor(mg.id),
                                  }}
                                  title={mg.name}
                                >
                                  <span className="truncate px-1">{mg.name.substring(0, 6)}</span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Exercise count overlay */}
                          <div className="absolute inset-0 flex items-center justify-end pr-3">
                            <Badge variant="outline" className="bg-white/80 text-xs">
                              {day.exercises?.length || 0} exercises
                            </Badge>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Muscle list */}
                    <div className="w-48 shrink-0 text-sm">
                      {day.muscleGroups.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {day.muscleGroups.map(mg => (
                            <Badge key={mg.id} variant="outline" className="text-xs">
                              {mg.name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Generate a schedule to see the timeline
                </div>
              )}
            </div>

            {/* Week summary */}
            {weeklySchedule && (
              <div className="mt-6 p-4 bg-muted rounded-xl">
                <h4 className="font-semibold text-lg mb-3">Week Summary</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Workout Days:</span>
                    <span className="ml-2 font-bold">{weeklySchedule.days.filter(d => !d.isRestDay).length}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Rest Days:</span>
                    <span className="ml-2 font-bold">{weeklySchedule.days.filter(d => d.isRestDay).length}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Total Conflicts:</span>
                    <span className="ml-2 font-bold">{weeklySchedule.conflicts.length}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Colors Used:</span>
                    <span className="ml-2 font-bold">{weeklySchedule.chromaticNumber}</span>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function getMuscleColor(muscleId: string): string {
  const colors: Record<string, string> = {
    chest: '#ef4444',
    back: '#3b82f6',
    shoulders: '#f97316',
    biceps: '#a855f7',
    triceps: '#ec4899',
    core: '#eab308',
    quadriceps: '#22c55e',
    hamstrings: '#10b981',
    glutes: '#14b8a6',
    calves: '#06b6d4',
    forearms: '#6b7280',
  };
  return colors[muscleId] || '#9ca3af';
}