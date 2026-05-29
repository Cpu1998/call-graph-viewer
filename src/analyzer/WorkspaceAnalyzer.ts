import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { CallGraph, GraphNode, GraphEdge } from '../types';
import { JsTsAnalyzer } from './JsTsAnalyzer';

interface FileNode {
  filePath: string;
  label: string;
  imports: { localName: string; source: string; resolvedPath: string }[];
  exports: string[];
}

export class WorkspaceAnalyzer {
  constructor(private jsTsAnalyzer: JsTsAnalyzer) {}

  async analyzeWorkspace(folder: vscode.WorkspaceFolder): Promise<CallGraph> {
    const nodes = new Map<string, GraphNode>();
    const edges: GraphEdge[] = [];
    const root = folder.uri.fsPath;
    const config = vscode.workspace.getConfiguration('callGraph');
    const excludePatterns = config.get<string[]>('excludePatterns', ['**/node_modules/**', '**/dist/**', '**/.git/**']);

    // Scan all source files
    const extensions = this.jsTsAnalyzer.extensions;
    const files = await this.scanFiles(root, extensions, excludePatterns);

    // Root node = workspace folder
    const rootId = `workspace:${root}`;
    const rootLabel = path.basename(root);
    nodes.set(rootId, {
      id: rootId,
      label: rootLabel,
      type: 'file',
      filePath: root,
      children: [],
      depth: 0,
    });

    // Parse each file
    const fileAnalyses = new Map<string, FileNode>();
    for (const filePath of files) {
      try {
        const analysis = await this.analyzeFileImports(filePath, root);
        fileAnalyses.set(filePath, analysis);
      } catch {
        // Skip unreadable files
      }
    }

    // Build directory hierarchy nodes
    const dirNodes = new Map<string, string>();
    dirNodes.set(root, rootId);

    for (const filePath of files) {
      const relPath = path.relative(root, filePath);
      const parts = relPath.split(path.sep);

      // Create directory nodes
      let currentDir = root;
      let parentId = rootId;

      for (let i = 0; i < parts.length - 1; i++) {
        currentDir = path.join(currentDir, parts[i]);
        if (!dirNodes.has(currentDir)) {
          const dirId = `dir:${currentDir}`;
          const dirLabel = parts[i] + '/';
          nodes.set(dirId, {
            id: dirId,
            label: dirLabel,
            type: 'file',
            filePath: currentDir,
            children: [],
            depth: i + 1,
          });
          edges.push({ source: parentId, target: dirId, type: 'import' });
          nodes.get(parentId)?.children.push(dirId);
          dirNodes.set(currentDir, dirId);
        }
        parentId = dirNodes.get(currentDir)!;
      }

      // Create file node
      const fileName = parts[parts.length - 1];
      const fileId = `file:${filePath}`;
      const analysis = fileAnalyses.get(filePath);

      nodes.set(fileId, {
        id: fileId,
        label: fileName,
        type: 'file',
        filePath,
        children: [],
        depth: parts.length,
        metadata: {
          imports: String(analysis?.imports.length || 0),
          exports: String(analysis?.exports.length || 0),
        },
      });

      edges.push({ source: parentId, target: fileId, type: 'reference' });
      nodes.get(parentId)?.children.push(fileId);
    }

    // Build import dependency edges between files
    for (const [filePath, analysis] of fileAnalyses) {
      const fileId = `file:${filePath}`;
      for (const imp of analysis.imports) {
        if (!imp.resolvedPath.startsWith('/')) continue; // skip external modules

        const targetFileId = `file:${imp.resolvedPath}`;
        if (nodes.has(targetFileId) && fileId !== targetFileId) {
          edges.push({
            source: fileId,
            target: targetFileId,
            type: 'import',
            label: imp.localName,
          });
        }
      }
    }

    // Collapse single-child directory chains
    this.collapseDirectories(nodes, edges, rootId);

    return {
      rootId,
      nodes,
      edges,
      language: 'workspace',
      timestamp: Date.now(),
    };
  }

  private async scanFiles(root: string, extensions: string[], excludes: string[]): Promise<string[]> {
    const results: string[] = [];

    const scanDir = async (dir: string) => {
      const entries = await fs.promises.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(root, fullPath);

        // Check exclusions
        if (excludes.some(pattern => {
          const glob = pattern.replace(/\*\*/g, '').replace(/\*/g, '').replace(/\//g, '');
          return relPath.includes(glob);
        })) {
          continue;
        }

        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules' && entry.name !== 'dist') {
          await scanDir(fullPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          if (extensions.includes(ext)) {
            results.push(fullPath);
          }
        }
      }
    };

    await scanDir(root);
    return results;
  }

  private async analyzeFileImports(filePath: string, workspaceRoot: string): Promise<FileNode> {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    const imports: FileNode['imports'] = [];
    const exports: string[] = [];

    const lines = content.split('\n');
    for (const line of lines) {
      // ES imports
      const importMatch = line.match(/import\s+(?:(\w+)|\{([^}]+)\}|\*\s+as\s+(\w+))\s+from\s+['"]([^'"]+)['"]/);
      if (importMatch) {
        const defaultImp = importMatch[1];
        const namedImps = importMatch[2];
        const source = importMatch[4];
        const resolvedPath = this.resolveModule(source, filePath, workspaceRoot);

        if (defaultImp) imports.push({ localName: defaultImp, source, resolvedPath });
        if (namedImps) {
          namedImps.split(',').map(s => s.trim()).filter(Boolean).forEach(name => {
            const parts = name.split(/\s+as\s+/);
            imports.push({ localName: parts[parts.length - 1].trim(), source, resolvedPath });
          });
        }
      }

      // require
      const requireMatch = line.match(/(?:const|let|var)\s+(?:(\w+)|\{([^}]+)\})\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)/);
      if (requireMatch) {
        const defaultImp = requireMatch[1];
        const namedImps = requireMatch[2];
        const source = requireMatch[3];
        const resolvedPath = this.resolveModule(source, filePath, workspaceRoot);

        if (defaultImp) imports.push({ localName: defaultImp, source, resolvedPath });
        if (namedImps) {
          namedImps.split(',').map(s => s.trim()).filter(Boolean).forEach(name => {
            imports.push({ localName: name, source, resolvedPath });
          });
        }
      }

      // Exports
      const exportMatch = line.match(/export\s+(?:default\s+)?(?:function\s+|class\s+|const\s+|let\s+|var\s+)?(\w+)/);
      if (exportMatch) exports.push(exportMatch[1]);
    }

    return { filePath, label: path.basename(filePath), imports, exports };
  }

  private resolveModule(source: string, fromFile: string, workspaceRoot: string): string {
    if (source.startsWith('.')) {
      const dir = path.dirname(fromFile);
      const resolved = path.resolve(dir, source);
      const exts = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];
      for (const ext of exts) {
        if (fs.existsSync(resolved + ext)) return resolved + ext;
      }
      if (fs.existsSync(resolved)) return resolved;
      return resolved;
    }

    const aliases = ['@/', '@@/', '~/'];
    for (const alias of aliases) {
      if (source.startsWith(alias)) {
        const rel = source.slice(alias.length);
        const resolved = path.join(workspaceRoot, 'src', rel);
        const exts = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];
        for (const ext of exts) {
          if (fs.existsSync(resolved + ext)) return resolved + ext;
        }
        return resolved;
      }
    }

    return source; // external module
  }

  private collapseDirectories(nodes: Map<string, GraphNode>, edges: GraphEdge[], rootId: string): void {
    // Don't collapse for now — keep full hierarchy
  }
}
