import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { CallGraph, GraphNode, GraphEdge, graphToJson } from '../types';
import { JsTsAnalyzer } from './JsTsAnalyzer';
import { WorkspaceAnalyzer } from './WorkspaceAnalyzer';

export interface LanguageAnalyzer {
  languageIds: string[];
  extensions: string[];
  analyze(uri: vscode.Uri, maxDepth: number): Promise<CallGraph>;
}

export class AnalyzerManager {
  private analyzers: LanguageAnalyzer[] = [];
  private cache = new Map<string, { graph: CallGraph; mtime: number }>();

  public readonly workspaceAnalyzer: WorkspaceAnalyzer;

  constructor() {
    this.analyzers = [new JsTsAnalyzer()];
    this.workspaceAnalyzer = new WorkspaceAnalyzer(this.analyzers[0] as JsTsAnalyzer);
  }

  async analyze(uri: vscode.Uri): Promise<CallGraph> {
    const config = vscode.workspace.getConfiguration('callGraph');
    const maxDepth = config.get<number>('maxDepth', 10);

    const filePath = uri.fsPath;
    const stat = await fs.promises.stat(filePath);
    const mtime = stat.mtimeMs;

    const cached = this.cache.get(filePath);
    if (cached && cached.mtime >= mtime) {
      return cached.graph;
    }

    const ext = path.extname(filePath);
    const analyzer = this.analyzers.find(a => a.extensions.includes(ext));

    if (!analyzer) {
      throw new Error(`Unsupported file type: ${ext}`);
    }

    const graph = await analyzer.analyze(uri, maxDepth);
    this.cache.set(filePath, { graph, mtime });
    return graph;
  }
}
