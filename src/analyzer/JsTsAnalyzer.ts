import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { LanguageAnalyzer } from './AnalyzerManager';
import { CallGraph, GraphNode, GraphEdge } from '../types';

interface ImportedModule {
  localName: string;
  source: string;
  resolvedPath: string;
  isDefault: boolean;
}

interface FunctionDef {
  name: string;
  id: string;
  line: number;
  calls: string[];
  imports: ImportedModule[];
}

interface ClassDef {
  name: string;
  id: string;
  line: number;
  methods: FunctionDef[];
}

interface FileAnalysis {
  filePath: string;
  imports: ImportedModule[];
  functions: FunctionDef[];
  classes: ClassDef[];
  exports: string[];
}

export class JsTsAnalyzer implements LanguageAnalyzer {
  languageIds = ['javascript', 'typescript', 'javascriptreact', 'typescriptreact'];
  extensions = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'];

  async analyze(uri: vscode.Uri, maxDepth: number): Promise<CallGraph> {
    const nodes = new Map<string, GraphNode>();
    const edges: GraphEdge[] = [];
    const workspaceRoot = vscode.workspace.getWorkspaceFolder(uri)?.uri.fsPath || path.dirname(uri.fsPath);

    const filePath = uri.fsPath;
    const fileName = path.basename(filePath);

    // Root node
    const rootId = `file:${filePath}`;
    nodes.set(rootId, {
      id: rootId,
      label: fileName,
      type: 'file',
      filePath,
      children: [],
      depth: 0,
    });

    // Parse the entry file
    const analysis = await this.analyzeFile(filePath, workspaceRoot);
    this.buildGraphFromAnalysis(analysis, rootId, nodes, edges, 0, maxDepth, workspaceRoot, new Set<string>());

    return {
      rootId,
      nodes,
      edges,
      language: path.extname(filePath).slice(1),
      timestamp: Date.now(),
    };
  }

  private async analyzeFile(filePath: string, workspaceRoot: string): Promise<FileAnalysis> {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    const imports: ImportedModule[] = [];
    const functions: FunctionDef[] = [];
    const classes: ClassDef[] = [];
    const exports: string[] = [];

    // Simple regex-based parsing (works for most cases without needing full AST)
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Import statements
      const importMatch = line.match(/import\s+(?:(\w+)|\{([^}]+)\}|\*\s+as\s+(\w+))\s+from\s+['"]([^'"]+)['"]/);
      if (importMatch) {
        const defaultImport = importMatch[1];
        const namedImports = importMatch[2];
        const namespaceImport = importMatch[3];
        const source = importMatch[4];

        const resolvedPath = this.resolveModule(source, filePath, workspaceRoot);

        if (defaultImport) {
          imports.push({ localName: defaultImport, source, resolvedPath, isDefault: true });
        }
        if (namedImports) {
          namedImports.split(',').map(s => s.trim()).filter(Boolean).forEach(name => {
            const parts = name.split(/\s+as\s+/);
            imports.push({
              localName: parts[parts.length - 1].trim(),
              source,
              resolvedPath,
              isDefault: false,
            });
          });
        }
        if (namespaceImport) {
          imports.push({ localName: namespaceImport, source, resolvedPath, isDefault: false });
        }
      }

      // require statements
      const requireMatch = line.match(/(?:const|let|var)\s+(?:(\w+)|\{([^}]+)\})\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)/);
      if (requireMatch) {
        const defaultImport = requireMatch[1];
        const namedImports = requireMatch[2];
        const source = requireMatch[3];
        const resolvedPath = this.resolveModule(source, filePath, workspaceRoot);

        if (defaultImport) {
          imports.push({ localName: defaultImport, source, resolvedPath, isDefault: true });
        }
        if (namedImports) {
          namedImports.split(',').map(s => s.trim()).filter(Boolean).forEach(name => {
            imports.push({ localName: name, source, resolvedPath, isDefault: false });
          });
        }
      }

      // Function declarations
      const funcMatch = line.match(/(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/);
      if (funcMatch) {
        const name = funcMatch[1];
        const funcBody = this.extractBlockBody(lines, i);
        const calls = this.extractCalls(funcBody);
        functions.push({
          name,
          id: `fn:${filePath}:${name}:${i + 1}`,
          line: i + 1,
          calls,
          imports,
        });
      }

      // Arrow functions / const functions
      const arrowMatch = line.match(/(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[^=])\s*=>/);
      if (arrowMatch) {
        const name = arrowMatch[1];
        const funcBody = this.extractBlockBody(lines, i);
        const calls = this.extractCalls(funcBody);
        functions.push({
          name,
          id: `fn:${filePath}:${name}:${i + 1}`,
          line: i + 1,
          calls,
          imports,
        });
      }

      // Class declarations
      const classMatch = line.match(/(?:export\s+)?(?:default\s+)?class\s+(\w+)/);
      if (classMatch) {
        const className = classMatch[1];
        const classBody = this.extractClassBody(lines, i);
        const methods: FunctionDef[] = [];

        for (const methodLine of classBody) {
          const methodMatch = methodLine.text.match(/(?:async\s+)?(\w+)\s*\(/);
          if (methodMatch && !['if', 'for', 'while', 'switch', 'catch'].includes(methodMatch[1])) {
            const methodName = methodMatch[1];
            const calls = this.extractCalls(methodLine.body);
            methods.push({
              name: methodName,
              id: `method:${filePath}:${className}.${methodName}:${methodLine.line}`,
              line: methodLine.line,
              calls,
              imports,
            });
          }
        }

        classes.push({
          name: className,
          id: `class:${filePath}:${className}:${i + 1}`,
          line: i + 1,
          methods,
        });
      }

      // Export detection
      const exportMatch = line.match(/export\s+(?:default\s+)?(?:function\s+)?(?:class\s+)?(?:const\s+)?(\w+)/);
      if (exportMatch) {
        exports.push(exportMatch[1]);
      }
    }

    return { filePath, imports, functions, classes, exports };
  }

  private extractBlockBody(lines: string[], startLine: number): string {
    let depth = 0;
    let body = '';
    let started = false;

    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i];
      for (const ch of line) {
        if (ch === '{') {
          depth++;
          started = true;
        } else if (ch === '}') {
          depth--;
          if (started && depth === 0) {
            return body;
          }
        }
      }
      if (started && depth > 0) {
        body += line + '\n';
      }
    }
    return body;
  }

  private extractClassBody(lines: string[], startLine: number): { text: string; body: string; line: number }[] {
    const methods: { text: string; body: string; line: number }[] = [];
    let depth = 0;
    let inClass = false;

    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i];
      for (const ch of line) {
        if (ch === '{') { depth++; inClass = true; }
        else if (ch === '}') {
          depth--;
          if (inClass && depth === 0) return methods;
        }
      }

      const methodMatch = line.match(/^\s*(?:async\s+)?(\w+)\s*\(/);
      if (methodMatch && !['if', 'for', 'while', 'switch', 'catch', 'constructor'].includes(methodMatch[1])) {
        const body = this.extractBlockBody(lines, i);
        methods.push({ text: line, body, line: i + 1 });
      }
    }
    return methods;
  }

  private extractCalls(body: string): string[] {
    const calls = new Set<string>();
    // Match function calls: functionName( or object.method(
    const callMatches = body.matchAll(/(?:(\w+)\s*\.\s*)?(\w+)\s*\(/g);
    for (const match of callMatches) {
      const obj = match[1];
      const fn = match[2];
      if (['if', 'for', 'while', 'switch', 'catch', 'return', 'const', 'let', 'var', 'new', 'console', 'require', 'import', 'typeof', 'async', 'await'].includes(fn)) {
        continue;
      }
      if (obj) {
        calls.add(`${obj}.${fn}`);
      } else {
        calls.add(fn);
      }
    }
    return Array.from(calls);
  }

  private resolveModule(source: string, fromFile: string, workspaceRoot: string): string {
    if (source.startsWith('.')) {
      const dir = path.dirname(fromFile);
      const resolved = path.resolve(dir, source);
      return this.resolveExtension(resolved);
    }

    // Try to resolve from node_modules
    const nodeModulesPath = path.join(workspaceRoot, 'node_modules', source);
    if (fs.existsSync(nodeModulesPath)) {
      return nodeModulesPath;
    }

    // Workspace alias resolution
    const possibleAliases = ['@/', '@@/', '~/'];
    for (const alias of possibleAliases) {
      if (source.startsWith(alias)) {
        const relativePath = source.slice(alias.length);
        const resolved = path.join(workspaceRoot, 'src', relativePath);
        return this.resolveExtension(resolved);
      }
    }

    return source;
  }

  private resolveExtension(filePath: string): string {
    const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];
    for (const ext of extensions) {
      if (fs.existsSync(filePath + ext)) return filePath + ext;
    }
    if (fs.existsSync(filePath)) return filePath;
    return filePath;
  }

  private buildGraphFromAnalysis(
    analysis: FileAnalysis,
    parentId: string,
    nodes: Map<string, GraphNode>,
    edges: GraphEdge[],
    currentDepth: number,
    maxDepth: number,
    workspaceRoot: string,
    visited: Set<string>
  ): void {
    if (currentDepth >= maxDepth || visited.has(analysis.filePath)) return;
    visited.add(analysis.filePath);

    const parent = nodes.get(parentId)!;

    // Add import edges
    for (const imp of analysis.imports) {
      const impId = `file:${imp.resolvedPath}`;
      if (!nodes.has(impId)) {
        nodes.set(impId, {
          id: impId,
          label: path.basename(imp.resolvedPath),
          type: 'import',
          filePath: imp.resolvedPath,
          children: [],
          depth: currentDepth + 1,
          metadata: { importedAs: imp.localName },
        });
      }
      edges.push({
        source: parentId,
        target: impId,
        type: 'import',
        label: imp.localName,
      });
      parent.children.push(impId);

      // Recursively analyze imported files
      if (fs.existsSync(imp.resolvedPath) && !visited.has(imp.resolvedPath)) {
        this.analyzeFile(imp.resolvedPath, workspaceRoot).then(subAnalysis => {
          this.buildGraphFromAnalysis(subAnalysis, impId, nodes, edges, currentDepth + 1, maxDepth, workspaceRoot, visited);
        });
      }
    }

    // Add function nodes
    for (const fn of analysis.functions) {
      nodes.set(fn.id, {
        id: fn.id,
        label: fn.name,
        type: 'function',
        filePath: analysis.filePath,
        line: fn.line,
        children: [],
        depth: currentDepth + 1,
      });
      edges.push({ source: parentId, target: fn.id, type: 'reference', line: fn.line });
      parent.children.push(fn.id);

      // Add call edges from function
      for (const call of fn.calls) {
        const callId = `call:${analysis.filePath}:${call}`;
        if (!nodes.has(callId)) {
          nodes.set(callId, {
            id: callId,
            label: call,
            type: 'function',
            filePath: analysis.filePath,
            children: [],
            depth: currentDepth + 2,
          });
        }
        edges.push({ source: fn.id, target: callId, type: 'call', label: call });
      }
    }

    // Add class nodes
    for (const cls of analysis.classes) {
      nodes.set(cls.id, {
        id: cls.id,
        label: cls.name,
        type: 'class',
        filePath: analysis.filePath,
        line: cls.line,
        children: [],
        depth: currentDepth + 1,
      });
      edges.push({ source: parentId, target: cls.id, type: 'reference', line: cls.line });
      parent.children.push(cls.id);

      // Add method nodes
      for (const method of cls.methods) {
        nodes.set(method.id, {
          id: method.id,
          label: `${cls.name}.${method.name}`,
          type: 'method',
          filePath: analysis.filePath,
          line: method.line,
          children: [],
          depth: currentDepth + 2,
        });
        edges.push({ source: cls.id, target: method.id, type: 'reference', line: method.line });
        cls.id && nodes.get(cls.id)?.children.push(method.id);

        // Add method call edges
        for (const call of method.calls) {
          const callId = `call:${analysis.filePath}:${call}`;
          if (!nodes.has(callId)) {
            nodes.set(callId, {
              id: callId,
              label: call,
              type: 'function',
              filePath: analysis.filePath,
              children: [],
              depth: currentDepth + 3,
            });
          }
          edges.push({ source: method.id, target: callId, type: 'call', label: call });
        }
      }
    }
  }
}
