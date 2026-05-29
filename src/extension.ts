import * as vscode from 'vscode';
import { CallGraphPanel } from './webview/CallGraphPanel';
import { AnalyzerManager } from './analyzer/AnalyzerManager';

let analyzerManager: AnalyzerManager;

export function activate(context: vscode.ExtensionContext) {
  analyzerManager = new AnalyzerManager();

  // Register commands
  const showGraphCmd = vscode.commands.registerCommand('callGraph.show', async (uri?: vscode.Uri) => {
    const targetUri = uri || vscode.window.activeTextEditor?.document.uri;
    if (!targetUri) {
      vscode.window.showWarningMessage('Please open a file or right-click a file in the explorer.');
      return;
    }
    await showCallGraph(context, targetUri);
  });

  const showFileGraphCmd = vscode.commands.registerCommand('callGraph.showFileGraph', async () => {
    const uri = vscode.window.activeTextEditor?.document.uri;
    if (!uri) {
      vscode.window.showWarningMessage('No active file.');
      return;
    }
    await showCallGraph(context, uri);
  });

  const refreshCmd = vscode.commands.registerCommand('callGraph.refresh', async () => {
    const panel = CallGraphPanel.currentPanel;
    if (panel) {
      const uri = panel.getSourceUri();
      if (uri) {
        const graph = await analyzerManager.analyze(uri);
        panel.updateGraph(graph);
      }
    }
  });

  const autoLayoutCmd = vscode.commands.registerCommand('callGraph.autoLayout', () => {
    CallGraphPanel.currentPanel?.autoLayout();
  });

  const showWorkspaceGraphCmd = vscode.commands.registerCommand('callGraph.showWorkspaceGraph', async () => {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders || folders.length === 0) {
      vscode.window.showWarningMessage('No workspace folder open.');
      return;
    }
    const folder = folders.length === 1 ? folders[0] : await vscode.window.showWorkspaceFolderPick();
    if (!folder) return;

    vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'Scanning workspace dependencies...', cancellable: false },
      async () => {
        const graph = await analyzerManager.workspaceAnalyzer.analyzeWorkspace(folder);
        const panel = CallGraphPanel.createOrShow(context.extensionUri, folder.uri);
        panel.updateGraph(graph);
      }
    );
  });

  context.subscriptions.push(showGraphCmd, showFileGraphCmd, refreshCmd, autoLayoutCmd, showWorkspaceGraphCmd);
}

async function showCallGraph(context: vscode.ExtensionContext, uri: vscode.Uri) {
  try {
    vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'Analyzing call graph...', cancellable: false },
      async () => {
        const graph = await analyzerManager.analyze(uri);
        const panel = CallGraphPanel.createOrShow(context.extensionUri, uri);
        panel.updateGraph(graph);
      }
    );
  } catch (err) {
    vscode.window.showErrorMessage(`Call Graph analysis failed: ${err}`);
  }
}

export function deactivate() {
  CallGraphPanel.currentPanel?.dispose();
}
