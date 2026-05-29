export interface GraphNode {
  id: string;
  label: string;
  type: 'file' | 'function' | 'class' | 'method' | 'import';
  filePath?: string;
  line?: number;
  column?: number;
  children: string[];
  depth: number;
  metadata?: Record<string, string>;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: 'call' | 'import' | 'inheritance' | 'reference';
  label?: string;
  line?: number;
}

export interface CallGraph {
  rootId: string;
  nodes: Map<string, GraphNode>;
  edges: GraphEdge[];
  language: string;
  timestamp: number;
}

export function graphToJson(graph: CallGraph): object {
  return {
    rootId: graph.rootId,
    nodes: Array.from(graph.nodes.entries()).map(([id, node]) => ({ id, ...node })),
    edges: graph.edges,
    language: graph.language,
    timestamp: graph.timestamp,
  };
}
