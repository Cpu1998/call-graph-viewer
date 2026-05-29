"use strict";var X=Object.create;var P=Object.defineProperty;var R=Object.getOwnPropertyDescriptor;var F=Object.getOwnPropertyNames;var W=Object.getPrototypeOf,$=Object.prototype.hasOwnProperty;var U=(r,e)=>{for(var o in e)P(r,o,{get:e[o],enumerable:!0})},H=(r,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of F(e))!$.call(r,t)&&t!==o&&P(r,t,{get:()=>e[t],enumerable:!(n=R(e,t))||n.enumerable});return r};var w=(r,e,o)=>(o=r!=null?X(W(r)):{},H(e||!r||!r.__esModule?P(o,"default",{value:r,enumerable:!0}):o,r)),j=r=>H(P({},"__esModule",{value:!0}),r);var Z={};U(Z,{activate:()=>q,deactivate:()=>V});module.exports=j(Z);var f=w(require("vscode"));var h=w(require("vscode"));function A(r){return{rootId:r.rootId,nodes:Array.from(r.nodes.entries()).map(([e,o])=>({id:e,...o})),edges:r.edges,language:r.language,timestamp:r.timestamp}}var z=class r{static currentPanel;static viewType="callGraphViewer";_panel;_extensionUri;_disposables=[];_sourceUri;_currentGraph;static createOrShow(e,o){let n=h.window.activeTextEditor?h.ViewColumn.Beside:h.ViewColumn.One;if(r.currentPanel)return r.currentPanel._panel.reveal(n),r.currentPanel._sourceUri=o,r.currentPanel;let t=h.window.createWebviewPanel(r.viewType,"\u{1F4CB} Call Graph",n,{enableScripts:!0,retainContextWhenHidden:!0,localResourceRoots:[e]});return r.currentPanel=new r(t,e,o),r.currentPanel}constructor(e,o,n){this._panel=e,this._extensionUri=o,this._sourceUri=n,this._update(),this._panel.onDidDispose(()=>this.dispose(),null,this._disposables),this._panel.webview.onDidReceiveMessage(t=>{switch(t.command){case"openFile":t.filePath&&h.workspace.openTextDocument(t.filePath).then(i=>{let a={};t.line&&(a.selection=new h.Range(t.line-1,0,t.line-1,0)),h.window.showTextDocument(i,a)});return;case"refresh":h.commands.executeCommand("callGraph.refresh");return;case"autoLayout":this.autoLayout();return}},null,this._disposables)}getSourceUri(){return this._sourceUri}updateGraph(e){this._currentGraph=e,this._panel.webview.postMessage({command:"updateGraph",data:A(e)})}autoLayout(){this._panel.webview.postMessage({command:"autoLayout"})}dispose(){for(r.currentPanel=void 0,this._panel.dispose();this._disposables.length;){let e=this._disposables.pop();e&&e.dispose()}}_update(){let e=this._panel.webview;this._panel.webview.html=this._getHtmlForWebview(e)}_getHtmlForWebview(e){let o=h.window.activeColorTheme.kind===h.ColorThemeKind.Dark;return`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Call Graph Viewer</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    :root {
      --bg: ${o?"#1a1a2e":"#f8f9fa"};
      --surface: ${o?"#16213e":"#ffffff"};
      --surface-hover: ${o?"#1f2b47":"#f0f0f0"};
      --border: ${o?"#2a3a5c":"#e0e0e0"};
      --text: ${o?"#e0e0e0":"#333333"};
      --text-secondary: ${o?"#8892b0":"#666666"};
      --accent: #42b883;
      --accent-light: ${o?"#2d7a5a":"#a8e6cf"};
      --accent-blue: #35495e;
      --node-file: #42b883;
      --node-fn: #6c5ce7;
      --node-class: #e17055;
      --node-method: #fdcb6e;
      --node-import: #74b9ff;
      --edge-call: #6c5ce7;
      --edge-import: #74b9ff;
      --edge-ref: #a29bfe;
      --shadow: ${o?"0 2px 8px rgba(0,0,0,0.3)":"0 2px 8px rgba(0,0,0,0.1)"};
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      overflow: hidden;
      height: 100vh;
    }

    /* Toolbar */
    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      z-index: 10;
    }

    .toolbar-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--accent);
      margin-right: 12px;
    }

    .toolbar-btn {
      padding: 4px 12px;
      background: transparent;
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text);
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .toolbar-btn:hover {
      background: var(--surface-hover);
      border-color: var(--accent);
    }

    .toolbar-btn.active {
      background: var(--accent);
      color: white;
      border-color: var(--accent);
    }

    .toolbar-separator {
      width: 1px;
      height: 20px;
      background: var(--border);
    }

    .search-box {
      padding: 4px 10px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text);
      font-size: 12px;
      width: 200px;
      outline: none;
    }

    .search-box:focus {
      border-color: var(--accent);
    }

    .node-count {
      margin-left: auto;
      font-size: 11px;
      color: var(--text-secondary);
    }

    /* Main layout */
    .main-container {
      display: flex;
      height: calc(100vh - 45px);
    }

    /* Sidebar - Tree view like Vue DevTools */
    .sidebar {
      width: 280px;
      background: var(--surface);
      border-right: 1px solid var(--border);
      overflow-y: auto;
      flex-shrink: 0;
    }

    .sidebar-header {
      padding: 10px 14px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      background: var(--surface);
      z-index: 5;
    }

    .tree-item {
      padding: 5px 10px 5px 14px;
      cursor: pointer;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 6px;
      border-left: 2px solid transparent;
      transition: all 0.15s;
    }

    .tree-item:hover {
      background: var(--surface-hover);
    }

    .tree-item.selected {
      background: var(--accent-light);
      border-left-color: var(--accent);
    }

    .tree-item .icon {
      font-size: 14px;
      width: 18px;
      text-align: center;
    }

    .tree-item .label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .tree-item .badge {
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 3px;
      background: var(--border);
      color: var(--text-secondary);
    }

    .tree-children {
      padding-left: 16px;
    }

    /* Canvas area */
    .canvas-container {
      flex: 1;
      position: relative;
      overflow: hidden;
    }

    canvas {
      display: block;
    }

    /* Detail panel */
    .detail-panel {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 300px;
      max-height: 300px;
      background: var(--surface);
      border-top: 1px solid var(--border);
      border-left: 1px solid var(--border);
      border-radius: 8px 0 0 0;
      box-shadow: var(--shadow);
      overflow-y: auto;
      display: none;
      z-index: 20;
    }

    .detail-panel.visible {
      display: block;
    }

    .detail-header {
      padding: 10px 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .detail-title {
      font-weight: 600;
      font-size: 13px;
    }

    .detail-close {
      cursor: pointer;
      color: var(--text-secondary);
    }

    .detail-content {
      padding: 10px 14px;
      font-size: 12px;
    }

    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
    }

    .detail-key {
      color: var(--text-secondary);
    }

    .detail-value {
      color: var(--text);
      font-family: 'Fira Code', monospace;
    }

    /* Minimap */
    .minimap {
      position: absolute;
      bottom: 12px;
      right: 12px;
      width: 150px;
      height: 100px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      box-shadow: var(--shadow);
      overflow: hidden;
      opacity: 0.8;
    }

    .minimap:hover {
      opacity: 1;
    }

    /* Zoom controls */
    .zoom-controls {
      position: absolute;
      bottom: 12px;
      left: 12px;
      display: flex;
      gap: 4px;
    }

    .zoom-btn {
      width: 32px;
      height: 32px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
    }

    .zoom-btn:hover {
      background: var(--surface-hover);
      border-color: var(--accent);
    }

    .zoom-level {
      padding: 0 8px;
      height: 32px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      font-size: 11px;
    }

    /* Empty state */
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--text-secondary);
    }

    .empty-state svg {
      width: 64px;
      height: 64px;
      margin-bottom: 16px;
      opacity: 0.5;
    }

    /* Tooltip */
    .tooltip {
      position: absolute;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 12px;
      box-shadow: var(--shadow);
      pointer-events: none;
      z-index: 100;
      display: none;
      max-width: 300px;
    }

    /* Legend */
    .legend {
      position: absolute;
      top: 12px;
      left: 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 11px;
      box-shadow: var(--shadow);
      display: flex;
      gap: 12px;
      z-index: 15;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .legend-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    /* Animations */
    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }

    .node-enter {
      animation: fadeIn 0.3s ease-out;
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span class="toolbar-title">\u{1F4CB} Call Graph</span>
    <button class="toolbar-btn" onclick="autoLayout()" title="Auto Layout">\u2B21 Layout</button>
    <div class="toolbar-separator"></div>
    <button class="toolbar-btn" onclick="setDirection('LR')" id="btn-lr">\u2192 LR</button>
    <button class="toolbar-btn active" onclick="setDirection('TB')" id="btn-tb">\u2193 TB</button>
    <div class="toolbar-separator"></div>
    <input type="text" class="search-box" placeholder="Search nodes..." oninput="filterNodes(this.value)">
    <span class="node-count" id="nodeCount">0 nodes \xB7 0 edges</span>
  </div>

  <div class="main-container">
    <div class="sidebar" id="sidebar">
      <div class="sidebar-header">Component Tree</div>
      <div id="treeContainer"></div>
    </div>
    <div class="canvas-container" id="canvasContainer">
      <div class="legend" id="legend">
        <div class="legend-item"><div class="legend-dot" style="background:var(--node-file)"></div> File</div>
        <div class="legend-item"><div class="legend-dot" style="background:var(--node-fn)"></div> Function</div>
        <div class="legend-item"><div class="legend-dot" style="background:var(--node-class)"></div> Class</div>
        <div class="legend-item"><div class="legend-dot" style="background:var(--node-method)"></div> Method</div>
        <div class="legend-item"><div class="legend-dot" style="background:var(--node-import)"></div> Import</div>
      </div>
      <canvas id="graphCanvas"></canvas>
      <div class="zoom-controls">
        <button class="zoom-btn" onclick="zoomIn()">+</button>
        <span class="zoom-level" id="zoomLevel">100%</span>
        <button class="zoom-btn" onclick="zoomOut()">\u2212</button>
        <button class="zoom-btn" onclick="resetView()" title="Reset">\u2302</button>
      </div>
      <div class="minimap">
        <canvas id="minimapCanvas" width="150" height="100"></canvas>
      </div>
      <div class="detail-panel" id="detailPanel">
        <div class="detail-header">
          <span class="detail-title" id="detailTitle">Node Details</span>
          <span class="detail-close" onclick="hideDetail()">\u2715</span>
        </div>
        <div class="detail-content" id="detailContent"></div>
      </div>
      <div class="tooltip" id="tooltip"></div>
    </div>
  </div>

  <script>
    // ========== Graph State ==========
    let graphData = null;
    let nodes = [];
    let edges = [];
    let layoutNodes = new Map();
    let selectedNode = null;
    let hoveredNode = null;
    let direction = 'LR';
    let searchTerm = '';
    let zoom = 1;
    let panX = 0, panY = 0;
    let isDragging = false;
    let isPanning = false;
    let lastMouse = { x: 0, y: 0 };

    const canvas = document.getElementById('graphCanvas');
    const ctx = canvas.getContext('2d');
    const container = document.getElementById('canvasContainer');

    const NODE_COLORS = {
      file: '#42b883',
      function: '#6c5ce7',
      class: '#e17055',
      method: '#fdcb6e',
      import: '#74b9ff',
    };

    const NODE_RADIUS = 8;
    const NODE_WIDTH = 160;
    const NODE_HEIGHT = 36;
    const LAYER_GAP = 80;
    const NODE_GAP = 20;

    // ========== Canvas Setup ==========
    function resizeCanvas() {
      canvas.width = container.clientWidth * devicePixelRatio;
      canvas.height = container.clientHeight * devicePixelRatio;
      canvas.style.width = container.clientWidth + 'px';
      canvas.style.height = container.clientHeight + 'px';
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      render();
    }

    window.addEventListener('resize', resizeCanvas);
    setTimeout(resizeCanvas, 100);

    // ========== Message Handler ==========
    window.addEventListener('message', event => {
      const msg = event.data;
      if (msg.command === 'updateGraph') {
        graphData = msg.data;
        loadData();
      } else if (msg.command === 'autoLayout') {
        autoLayout();
      }
    });

    // ========== Data Loading ==========
    function loadData() {
      if (!graphData) return;
      nodes = graphData.nodes;
      edges = graphData.edges;

      document.getElementById('nodeCount').textContent =
        nodes.length + ' nodes \xB7 ' + edges.length + ' edges';

      autoLayout();
      buildTree();
    }

    // ========== Layout Algorithm ==========
    function autoLayout() {
      if (!nodes.length) return;

      // Build adjacency lists
      const childrenMap = new Map();
      const parentMap = new Map();
      const nodeMap = new Map();
      nodes.forEach(n => {
        nodeMap.set(n.id, n);
        childrenMap.set(n.id, []);
        parentMap.set(n.id, []);
      });
      edges.forEach(e => {
        if (childrenMap.has(e.source)) childrenMap.get(e.source).push(e.target);
        if (parentMap.has(e.target)) parentMap.get(e.target).push(e.source);
      });

      // Find root (node with no parents, or use rootId)
      let rootId = graphData.rootId;
      if (!nodeMap.has(rootId)) {
        rootId = nodes.find(n => parentMap.get(n.id).length === 0)?.id || nodes[0].id;
      }

      // BFS to assign layers
      const layers = new Map();
      const visited = new Set();
      const queue = [{ id: rootId, depth: 0 }];

      while (queue.length) {
        const { id, depth } = queue.shift();
        if (visited.has(id)) continue;
        visited.add(id);

        layers.set(id, depth);
        const children = childrenMap.get(id) || [];
        // Sort children by number of connections (optimize layout)
        children.sort((a, b) => {
          const aConns = (childrenMap.get(a) || []).length + (parentMap.get(a) || []).length;
          const bConns = (childrenMap.get(b) || []).length + (parentMap.get(b) || []).length;
          return bConns - aConns;
        });
        children.forEach(childId => {
          if (!visited.has(childId)) {
            queue.push({ id: childId, depth: depth + 1 });
          }
        });
      }

      // Assign unvisited nodes
      nodes.forEach(n => {
        if (!layers.has(n.id)) layers.set(n.id, nodes.length);
      });

      // Group by layers
      const layerGroups = new Map();
      nodes.forEach(n => {
        const layer = layers.get(n.id);
        if (!layerGroups.has(layer)) layerGroups.set(layer, []);
        layerGroups.get(layer).push(n);
      });

      // Sort layers
      const sortedLayers = Array.from(layerGroups.entries()).sort((a, b) => a[0] - b[0]);

      // Position nodes with automatic optimization
      const isHorizontal = direction === 'LR' || direction === 'RL';
      const maxLayerSize = Math.max(...Array.from(layerGroups.values()).map(g => g.length));
      const totalLayers = sortedLayers.length;

      // Calculate centering offsets
      const canvasW = container.clientWidth;
      const canvasH = container.clientHeight;

      sortedLayers.forEach(([layer, groupNodes], layerIdx) => {
        const groupSize = groupNodes.length;
        const totalSpan = groupSize * (NODE_HEIGHT + NODE_GAP) - NODE_GAP;

        // Optimize: order nodes to minimize edge crossings
        if (layerIdx > 0) {
          groupNodes.sort((a, b) => {
            const aParents = parentMap.get(a.id) || [];
            const bParents = parentMap.get(b.id) || [];
            const aAvg = aParents.reduce((s, p) => s + (layoutNodes.get(p)?.posAlong || 0), 0) / (aParents.length || 1);
            const bAvg = bParents.reduce((s, p) => s + (layoutNodes.get(p)?.posAlong || 0), 0) / (bParents.length || 1);
            return aAvg - bAvg;
          });
        }

        groupNodes.forEach((n, idx) => {
          const posAlong = idx - (groupSize - 1) / 2;

          let x, y;
          if (direction === 'LR') {
            x = layerIdx * (NODE_WIDTH + LAYER_GAP) + 100;
            y = posAlong * (NODE_HEIGHT + NODE_GAP) + canvasH / 2;
          } else if (direction === 'RL') {
            x = canvasW - layerIdx * (NODE_WIDTH + LAYER_GAP) - 100;
            y = posAlong * (NODE_HEIGHT + NODE_GAP) + canvasH / 2;
          } else if (direction === 'TB') {
            x = posAlong * (NODE_WIDTH + NODE_GAP) + canvasW / 2;
            y = layerIdx * (NODE_HEIGHT + LAYER_GAP) + 80;
          } else {
            x = posAlong * (NODE_WIDTH + NODE_GAP) + canvasW / 2;
            y = canvasH - layerIdx * (NODE_HEIGHT + LAYER_GAP) - 80;
          }

          layoutNodes.set(n.id, { x, y, posAlong, width: NODE_WIDTH, height: NODE_HEIGHT });
        });
      });

      // Center the graph
      centerGraph();
      render();
      renderMinimap();
    }

    function centerGraph() {
      if (!layoutNodes.size) return;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      layoutNodes.forEach(n => {
        minX = Math.min(minX, n.x - n.width / 2);
        maxX = Math.max(maxX, n.x + n.width / 2);
        minY = Math.min(minY, n.y - n.height / 2);
        maxY = Math.max(maxY, n.y + n.height / 2);
      });

      const gw = maxX - minX;
      const gh = maxY - minY;
      const cw = container.clientWidth;
      const ch = container.clientHeight;

      zoom = Math.min(cw / (gw + 100), ch / (gh + 100), 1.5);
      zoom = Math.max(0.2, Math.min(zoom, 2));
      panX = (cw - gw * zoom) / 2 - minX * zoom;
      panY = (ch - gh * zoom) / 2 - minY * zoom;

      updateZoomLevel();
    }

    // ========== Rendering ==========
    function render() {
      if (!ctx) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.translate(panX, panY);
      ctx.scale(zoom, zoom);

      // Draw edges
      edges.forEach(e => {
        const src = layoutNodes.get(e.source);
        const tgt = layoutNodes.get(e.target);
        if (!src || !tgt) return;

        const color = e.type === 'import' ? 'var(--edge-import)' :
                      e.type === 'call' ? 'var(--edge-call)' : 'var(--edge-ref)';

        ctx.beginPath();
        ctx.strokeStyle = e.type === 'import' ? '#74b9ff' :
                         e.type === 'call' ? '#6c5ce7' : '#a29bfe';
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.6;

        // Curved edge
        const sx = src.x, sy = src.y;
        const tx = tgt.x, ty = tgt.y;

        if (direction === 'LR' || direction === 'RL') {
          const mx = (sx + tx) / 2;
          ctx.moveTo(sx + NODE_WIDTH / 2, sy);
          ctx.bezierCurveTo(mx, sy, mx, ty, tx - NODE_WIDTH / 2, ty);
        } else {
          const my = (sy + ty) / 2;
          ctx.moveTo(sx, sy + NODE_HEIGHT / 2);
          ctx.bezierCurveTo(sx, my, tx, my, tx, ty - NODE_HEIGHT / 2);
        }

        ctx.stroke();
        ctx.globalAlpha = 1;

        // Arrow
        const angle = Math.atan2(ty - sy, tx - sx);
        const arrowSize = 6;
        const arrowX = tx - Math.cos(angle) * (NODE_WIDTH / 2 + 4);
        const arrowY = ty - Math.sin(angle) * (NODE_HEIGHT / 2 + 4);
        ctx.beginPath();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(arrowX - arrowSize * Math.cos(angle - 0.4), arrowY - arrowSize * Math.sin(angle - 0.4));
        ctx.lineTo(arrowX - arrowSize * Math.cos(angle + 0.4), arrowY - arrowSize * Math.sin(angle + 0.4));
        ctx.fill();
      });

      // Draw nodes
      nodes.forEach(n => {
        const pos = layoutNodes.get(n.id);
        if (!pos) return;

        const isHovered = hoveredNode === n.id;
        const isSelected = selectedNode === n.id;
        const isFiltered = searchTerm && !n.label.toLowerCase().includes(searchTerm.toLowerCase());
        const color = NODE_COLORS[n.type] || '#999';

        ctx.globalAlpha = isFiltered ? 0.2 : 1;

        // Node background
        const x = pos.x - pos.width / 2;
        const y = pos.y - pos.height / 2;

        ctx.beginPath();
        ctx.fillStyle = isSelected ? color : (isDark() ? '#1f2b47' : '#ffffff');
        roundRect(ctx, x, y, pos.width, pos.height, 8);
        ctx.fill();

        // Border
        ctx.strokeStyle = isSelected ? color : (isHovered ? color : '#2a3a5c');
        ctx.lineWidth = isSelected ? 2 : (isHovered ? 1.5 : 1);
        ctx.stroke();

        // Color indicator dot
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(x + 14, pos.y, 4, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = isSelected ? '#ffffff' : (isDark() ? '#e0e0e0' : '#333');
        ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textBaseline = 'middle';
        const label = truncate(n.label, 18);
        ctx.fillText(label, x + 26, pos.y);

        // Type badge
        ctx.font = '9px -apple-system, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(n.type, x + pos.width - ctx.measureText(n.type).width - 8, pos.y);

        ctx.globalAlpha = 1;
      });

      ctx.restore();
    }

    function isDark() {
      return getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().includes('#1a');
    }

    function roundRect(ctx, x, y, w, h, r) {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
    }

    function truncate(str, max) {
      return str.length > max ? str.slice(0, max - 1) + '\u2026' : str;
    }

    // ========== Minimap ==========
    function renderMinimap() {
      const mc = document.getElementById('minimapCanvas');
      const mctx = mc.getContext('2d');
      mctx.clearRect(0, 0, 150, 100);

      if (!layoutNodes.size) return;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      layoutNodes.forEach(n => {
        minX = Math.min(minX, n.x);
        maxX = Math.max(maxX, n.x);
        minY = Math.min(minY, n.y);
        maxY = Math.max(maxY, n.y);
      });

      const gw = maxX - minX + 200 || 1;
      const gh = maxY - minY + 200 || 1;
      const scale = Math.min(140 / gw, 90 / gh);

      const ox = 5 + (140 - gw * scale) / 2 - minX * scale;
      const oy = 5 + (90 - gh * scale) / 2 - minY * scale;

      // Draw nodes
      nodes.forEach(n => {
        const pos = layoutNodes.get(n.id);
        if (!pos) return;
        mctx.fillStyle = NODE_COLORS[n.type] || '#999';
        mctx.fillRect(ox + pos.x * scale - 2, oy + pos.y * scale - 1, 4, 2);
      });

      // Viewport indicator
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      const vx = (-panX / zoom) * scale + ox;
      const vy = (-panY / zoom) * scale + oy;
      const vw = (cw / zoom) * scale;
      const vh = (ch / zoom) * scale;

      mctx.strokeStyle = 'rgba(66, 184, 131, 0.5)';
      mctx.lineWidth = 1;
      mctx.strokeRect(vx, vy, vw, vh);
    }

    // ========== Tree View ==========
    function buildTree() {
      const container = document.getElementById('treeContainer');
      container.innerHTML = '';

      if (!nodes.length) return;

      const nodeMap = new Map();
      nodes.forEach(n => nodeMap.set(n.id, n));

      const childrenMap = new Map();
      edges.forEach(e => {
        if (!childrenMap.has(e.source)) childrenMap.set(e.source, []);
        childrenMap.get(e.source).push(e.target);
      });

      function buildNode(nodeId, depth) {
        const node = nodeMap.get(nodeId);
        if (!node) return '';

        const children = childrenMap.get(nodeId) || [];
        const hasChildren = children.length > 0;
        const icon = getNodeIcon(node.type);
        const isSelected = selectedNode === nodeId;

        return '<div class="tree-item' + (isSelected ? ' selected' : '') + '" ' +
          'onclick="selectNode(\\'' + nodeId + '\\')" ' +
          'onmouseenter="hoverNode(\\'' + nodeId + '\\')" ' +
          'onmouseleave="unhoverNode()" ' +
          'style="padding-left:' + (14 + depth * 16) + 'px">' +
          (hasChildren ? '<span class="icon" onclick="event.stopPropagation();toggleChildren(this)">\u25B8</span>' : '<span class="icon">\xB7</span>') +
          '<span class="label">' + icon + ' ' + escapeHtml(node.label) + '</span>' +
          (hasChildren ? '<span class="badge">' + children.length + '</span>' : '') +
          '</div>' +
          (hasChildren ? '<div class="tree-children">' +
            children.map(cid => buildNode(cid, depth + 1)).join('') +
            '</div>' : '');
      }

      container.innerHTML = buildNode(graphData.rootId, 0);
    }

    function getNodeIcon(type) {
      switch(type) {
        case 'file': return '\u{1F4C4}';
        case 'function': return '\u26A1';
        case 'class': return '\u{1F3D7}\uFE0F';
        case 'method': return '\u{1F527}';
        case 'import': return '\u{1F4E6}';
        default: return '\xB7';
      }
    }

    function escapeHtml(str) {
      return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // ========== Interaction ==========
    function selectNode(id) {
      selectedNode = id;
      showDetail(id);
      render();
      buildTree();

      // Pan to node
      const pos = layoutNodes.get(id);
      if (pos) {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        panX = cw / 2 - pos.x * zoom;
        panY = ch / 2 - pos.y * zoom;
        render();
      }
    }

    function hoverNode(id) {
      hoveredNode = id;
      render();
    }

    function unhoverNode() {
      hoveredNode = null;
      render();
    }

    function showDetail(id) {
      const node = nodes.find(n => n.id === id);
      if (!node) return;

      const panel = document.getElementById('detailPanel');
      const title = document.getElementById('detailTitle');
      const content = document.getElementById('detailContent');

      title.textContent = node.label;
      content.innerHTML =
        '<div class="detail-row"><span class="detail-key">Type</span><span class="detail-value">' + node.type + '</span></div>' +
        (node.filePath ? '<div class="detail-row"><span class="detail-key">File</span><span class="detail-value" style="cursor:pointer;color:var(--accent)" onclick="openFile(\\'' + node.filePath + '\\',' + (node.line || 0) + ')">' + node.filePath.split('/').pop() + '</span></div>' : '') +
        (node.line ? '<div class="detail-row"><span class="detail-key">Line</span><span class="detail-value">' + node.line + '</span></div>' : '') +
        (node.depth !== undefined ? '<div class="detail-row"><span class="detail-key">Depth</span><span class="detail-value">' + node.depth + '</span></div>' : '');

      // Show connected edges
      const connected = edges.filter(e => e.source === id || e.target === id);
      if (connected.length) {
        content.innerHTML += '<div style="margin-top:8px;font-weight:600;color:var(--text-secondary)">Connections (' + connected.length + ')</div>';
        connected.slice(0, 10).forEach(e => {
          const other = e.source === id ? e.target : e.source;
          const otherNode = nodes.find(n => n.id === other);
          if (otherNode) {
            content.innerHTML += '<div class="detail-row"><span class="detail-key">' + e.type + '</span><span class="detail-value">' + otherNode.label + '</span></div>';
          }
        });
      }

      panel.classList.add('visible');
    }

    function hideDetail() {
      document.getElementById('detailPanel').classList.remove('visible');
    }

    function openFile(filePath, line) {
      vscode.postMessage({ command: 'openFile', filePath, line });
    }

    function filterNodes(term) {
      searchTerm = term;
      render();
    }

    // ========== Controls ==========
    function zoomIn() {
      zoom = Math.min(zoom * 1.2, 3);
      updateZoomLevel();
      render();
      renderMinimap();
    }

    function zoomOut() {
      zoom = Math.max(zoom / 1.2, 0.1);
      updateZoomLevel();
      render();
      renderMinimap();
    }

    function resetView() {
      centerGraph();
      render();
      renderMinimap();
    }

    function updateZoomLevel() {
      document.getElementById('zoomLevel').textContent = Math.round(zoom * 100) + '%';
    }

    function setDirection(dir) {
      direction = dir;
      document.querySelectorAll('.toolbar-btn').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-' + dir.toLowerCase()).classList.add('active');
      autoLayout();
    }

    // ========== Mouse Events ==========
    canvas.addEventListener('mousedown', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left - panX) / zoom;
      const my = (e.clientY - rect.top - panY) / zoom;

      // Check node hit
      let hitNode = null;
      nodes.forEach(n => {
        const pos = layoutNodes.get(n.id);
        if (!pos) return;
        if (Math.abs(mx - pos.x) < pos.width / 2 && Math.abs(my - pos.y) < pos.height / 2) {
          hitNode = n;
        }
      });

      if (hitNode) {
        selectNode(hitNode.id);
      } else {
        isPanning = true;
        lastMouse = { x: e.clientX, y: e.clientY };
      }
    });

    canvas.addEventListener('mousemove', e => {
      if (isPanning) {
        panX += e.clientX - lastMouse.x;
        panY += e.clientY - lastMouse.y;
        lastMouse = { x: e.clientX, y: e.clientY };
        render();
        renderMinimap();
      }

      // Hover detection
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left - panX) / zoom;
      const my = (e.clientY - rect.top - panY) / zoom;

      let newHover = null;
      nodes.forEach(n => {
        const pos = layoutNodes.get(n.id);
        if (!pos) return;
        if (Math.abs(mx - pos.x) < pos.width / 2 && Math.abs(my - pos.y) < pos.height / 2) {
          newHover = n.id;
        }
      });

      if (newHover !== hoveredNode) {
        hoveredNode = newHover;
        render();
        canvas.style.cursor = newHover ? 'pointer' : 'grab';
      }
    });

    canvas.addEventListener('mouseup', () => { isPanning = false; });
    canvas.addEventListener('mouseleave', () => { isPanning = false; });

    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const oldZoom = zoom;
      zoom *= e.deltaY > 0 ? 0.9 : 1.1;
      zoom = Math.max(0.1, Math.min(zoom, 3));

      panX = mx - (mx - panX) * (zoom / oldZoom);
      panY = my - (my - panY) * (zoom / oldZoom);

      updateZoomLevel();
      render();
      renderMinimap();
    }, { passive: false });

    // Initial empty state
    document.getElementById('treeContainer').innerHTML =
      '<div style="padding:40px 20px;text-align:center;color:var(--text-secondary)">' +
      '<div style="font-size:32px;margin-bottom:12px">\u{1F4CB}</div>' +
      '<div>Open a file and run "Show Call Graph" to visualize</div></div>';
  </script>
</body>
</html>`}};var _=w(require("vscode")),O=w(require("path")),Y=w(require("fs"));var S=w(require("vscode")),x=w(require("path")),C=w(require("fs")),D=class{languageIds=["javascript","typescript","javascriptreact","typescriptreact"];extensions=[".js",".jsx",".ts",".tsx",".mjs",".cjs"];async analyze(e,o){let n=new Map,t=[],i=S.workspace.getWorkspaceFolder(e)?.uri.fsPath||x.dirname(e.fsPath),a=e.fsPath,p=x.basename(a),l=`file:${a}`;n.set(l,{id:l,label:p,type:"file",filePath:a,children:[],depth:0});let d=await this.analyzeFile(a,i);return this.buildGraphFromAnalysis(d,l,n,t,0,o,i,new Set),{rootId:l,nodes:n,edges:t,language:x.extname(a).slice(1),timestamp:Date.now()}}async analyzeFile(e,o){let n=await C.promises.readFile(e,"utf-8"),t=[],i=[],a=[],p=[],l=n.split(`
`);for(let d=0;d<l.length;d++){let s=l[d],c=s.match(/import\s+(?:(\w+)|\{([^}]+)\}|\*\s+as\s+(\w+))\s+from\s+['"]([^'"]+)['"]/);if(c){let u=c[1],y=c[2],g=c[3],v=c[4],b=this.resolveModule(v,e,o);u&&t.push({localName:u,source:v,resolvedPath:b,isDefault:!0}),y&&y.split(",").map(E=>E.trim()).filter(Boolean).forEach(E=>{let N=E.split(/\s+as\s+/);t.push({localName:N[N.length-1].trim(),source:v,resolvedPath:b,isDefault:!1})}),g&&t.push({localName:g,source:v,resolvedPath:b,isDefault:!1})}let m=s.match(/(?:const|let|var)\s+(?:(\w+)|\{([^}]+)\})\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)/);if(m){let u=m[1],y=m[2],g=m[3],v=this.resolveModule(g,e,o);u&&t.push({localName:u,source:g,resolvedPath:v,isDefault:!0}),y&&y.split(",").map(b=>b.trim()).filter(Boolean).forEach(b=>{t.push({localName:b,source:g,resolvedPath:v,isDefault:!1})})}let M=s.match(/(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/);if(M){let u=M[1],y=this.extractBlockBody(l,d),g=this.extractCalls(y);i.push({name:u,id:`fn:${e}:${u}:${d+1}`,line:d+1,calls:g,imports:t})}let T=s.match(/(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[^=])\s*=>/);if(T){let u=T[1],y=this.extractBlockBody(l,d),g=this.extractCalls(y);i.push({name:u,id:`fn:${e}:${u}:${d+1}`,line:d+1,calls:g,imports:t})}let L=s.match(/(?:export\s+)?(?:default\s+)?class\s+(\w+)/);if(L){let u=L[1],y=this.extractClassBody(l,d),g=[];for(let v of y){let b=v.text.match(/(?:async\s+)?(\w+)\s*\(/);if(b&&!["if","for","while","switch","catch"].includes(b[1])){let E=b[1],N=this.extractCalls(v.body);g.push({name:E,id:`method:${e}:${u}.${E}:${v.line}`,line:v.line,calls:N,imports:t})}}a.push({name:u,id:`class:${e}:${u}:${d+1}`,line:d+1,methods:g})}let k=s.match(/export\s+(?:default\s+)?(?:function\s+)?(?:class\s+)?(?:const\s+)?(\w+)/);k&&p.push(k[1])}return{filePath:e,imports:t,functions:i,classes:a,exports:p}}extractBlockBody(e,o){let n=0,t="",i=!1;for(let a=o;a<e.length;a++){let p=e[a];for(let l of p)if(l==="{")n++,i=!0;else if(l==="}"&&(n--,i&&n===0))return t;i&&n>0&&(t+=p+`
`)}return t}extractClassBody(e,o){let n=[],t=0,i=!1;for(let a=o;a<e.length;a++){let p=e[a];for(let d of p)if(d==="{")t++,i=!0;else if(d==="}"&&(t--,i&&t===0))return n;let l=p.match(/^\s*(?:async\s+)?(\w+)\s*\(/);if(l&&!["if","for","while","switch","catch","constructor"].includes(l[1])){let d=this.extractBlockBody(e,a);n.push({text:p,body:d,line:a+1})}}return n}extractCalls(e){let o=new Set,n=e.matchAll(/(?:(\w+)\s*\.\s*)?(\w+)\s*\(/g);for(let t of n){let i=t[1],a=t[2];["if","for","while","switch","catch","return","const","let","var","new","console","require","import","typeof","async","await"].includes(a)||(i?o.add(`${i}.${a}`):o.add(a))}return Array.from(o)}resolveModule(e,o,n){if(e.startsWith(".")){let a=x.dirname(o),p=x.resolve(a,e);return this.resolveExtension(p)}let t=x.join(n,"node_modules",e);if(C.existsSync(t))return t;let i=["@/","@@/","~/"];for(let a of i)if(e.startsWith(a)){let p=e.slice(a.length),l=x.join(n,"src",p);return this.resolveExtension(l)}return e}resolveExtension(e){let o=[".ts",".tsx",".js",".jsx",".mjs","/index.ts","/index.tsx","/index.js","/index.jsx"];for(let n of o)if(C.existsSync(e+n))return e+n;return C.existsSync(e),e}buildGraphFromAnalysis(e,o,n,t,i,a,p,l){if(i>=a||l.has(e.filePath))return;l.add(e.filePath);let d=n.get(o);for(let s of e.imports){let c=`file:${s.resolvedPath}`;n.has(c)||n.set(c,{id:c,label:x.basename(s.resolvedPath),type:"import",filePath:s.resolvedPath,children:[],depth:i+1,metadata:{importedAs:s.localName}}),t.push({source:o,target:c,type:"import",label:s.localName}),d.children.push(c),C.existsSync(s.resolvedPath)&&!l.has(s.resolvedPath)&&this.analyzeFile(s.resolvedPath,p).then(m=>{this.buildGraphFromAnalysis(m,c,n,t,i+1,a,p,l)})}for(let s of e.functions){n.set(s.id,{id:s.id,label:s.name,type:"function",filePath:e.filePath,line:s.line,children:[],depth:i+1}),t.push({source:o,target:s.id,type:"reference",line:s.line}),d.children.push(s.id);for(let c of s.calls){let m=`call:${e.filePath}:${c}`;n.has(m)||n.set(m,{id:m,label:c,type:"function",filePath:e.filePath,children:[],depth:i+2}),t.push({source:s.id,target:m,type:"call",label:c})}}for(let s of e.classes){n.set(s.id,{id:s.id,label:s.name,type:"class",filePath:e.filePath,line:s.line,children:[],depth:i+1}),t.push({source:o,target:s.id,type:"reference",line:s.line}),d.children.push(s.id);for(let c of s.methods){n.set(c.id,{id:c.id,label:`${s.name}.${c.name}`,type:"method",filePath:e.filePath,line:c.line,children:[],depth:i+2}),t.push({source:s.id,target:c.id,type:"reference",line:c.line}),s.id&&n.get(s.id)?.children.push(c.id);for(let m of c.calls){let M=`call:${e.filePath}:${m}`;n.has(M)||n.set(M,{id:M,label:m,type:"function",filePath:e.filePath,children:[],depth:i+3}),t.push({source:c.id,target:M,type:"call",label:m})}}}}};var I=class{analyzers=[];cache=new Map;constructor(){this.analyzers=[new D]}async analyze(e){let n=_.workspace.getConfiguration("callGraph").get("maxDepth",10),t=e.fsPath,a=(await Y.promises.stat(t)).mtimeMs,p=this.cache.get(t);if(p&&p.mtime>=a)return p.graph;let l=O.extname(t),d=this.analyzers.find(c=>c.extensions.includes(l));if(!d)throw new Error(`Unsupported file type: ${l}`);let s=await d.analyze(e,n);return this.cache.set(t,{graph:s,mtime:a}),s}};var G;function q(r){G=new I;let e=f.commands.registerCommand("callGraph.show",async i=>{let a=i||f.window.activeTextEditor?.document.uri;if(!a){f.window.showWarningMessage("Please open a file or right-click a file in the explorer.");return}await B(r,a)}),o=f.commands.registerCommand("callGraph.showFileGraph",async()=>{let i=f.window.activeTextEditor?.document.uri;if(!i){f.window.showWarningMessage("No active file.");return}await B(r,i)}),n=f.commands.registerCommand("callGraph.refresh",async()=>{let i=z.currentPanel;if(i){let a=i.getSourceUri();if(a){let p=await G.analyze(a);i.updateGraph(p)}}}),t=f.commands.registerCommand("callGraph.autoLayout",()=>{z.currentPanel?.autoLayout()});r.subscriptions.push(e,o,n,t)}async function B(r,e){try{f.window.withProgress({location:f.ProgressLocation.Notification,title:"Analyzing call graph...",cancellable:!1},async()=>{let o=await G.analyze(e);z.createOrShow(r.extensionUri,e).updateGraph(o)})}catch(o){f.window.showErrorMessage(`Call Graph analysis failed: ${o}`)}}function V(){z.currentPanel?.dispose()}0&&(module.exports={activate,deactivate});
