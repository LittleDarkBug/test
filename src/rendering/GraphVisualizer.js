import * as BABYLON from '@babylonjs/core';
import * as GUI from '@babylonjs/gui';
import { Graph } from '../core/Graph.js';
import { GraphLoader } from '../core/GraphLoader.js';
import { ForceDirectedLayout } from '../core/layouts/ForceDirectedLayout.js';
import { CircularLayout } from '../core/layouts/CircularLayout.js';
import { GridLayout } from '../core/layouts/GridLayout.js';
import { SphereLayout } from '../core/layouts/SphereLayout.js';
import { HierarchicalLayout } from '../core/layouts/HierarchicalLayout.js';
import { HelixLayout } from '../core/layouts/HelixLayout.js';
import { CubeLayout } from '../core/layouts/CubeLayout.js';
import { VRController } from '../immersive/VRController.js';
import { NodeInteraction } from '../immersive/NodeInteraction.js';

export class GraphVisualizer {
  constructor(graphData) {
    this.graphData = graphData;
    this.graph = null;
    this.engine = null;
    this.scene = null;
    this.camera = null;
    this.canvas = null;
    this.nodes = new Map();
    this.edges = [];
    this.vrController = null;
    this.nodeInteraction = null;
    this.onBack = null;
    this.uiContainer = null;
    this.currentLayout = 'force-directed';
    this.selectedNodeMesh = null;
    this.nodeInfoPanel = null;
    this.layoutPanel = null;
  }

  initialize() {
    try {
      const normalizedData = GraphLoader.loadFromData(this.graphData);
      this.graph = new Graph(normalizedData);
      this.graph.validate();

      this.setupCanvas();
      this.setupEngine();
      this.setupScene();
      this.setupCamera();
      this.setupLights();
      this.renderGraph();
      this.setupUI();
      this.setupVR();
      
      this.engine.runRenderLoop(() => {
        // Mise à jour manipulation graphe en VR
        if (this.vrController && this.vrController.isInVR) {
          this.vrController.updateGraphManipulation();
        }
        this.scene.render();
      });

      window.addEventListener('resize', () => {
        this.engine.resize();
      });

    } catch (error) {
      console.error('Erreur lors de l\'initialisation:', error);
      alert(`Erreur: ${error.message}`);
      this.onBack?.();
    }
  }

  setupCanvas() {
    this.canvas = document.getElementById('renderCanvas');
    this.canvas.classList.remove('hidden');
    document.getElementById('app').style.display = 'none';

    this.preventBrowserZoom();
  }

  preventBrowserZoom() {
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
    }, { passive: false });

    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    }, { passive: false });

    document.addEventListener('gesturestart', (e) => {
      e.preventDefault();
    });

    document.addEventListener('gesturechange', (e) => {
      e.preventDefault();
    });

    document.addEventListener('gestureend', (e) => {
      e.preventDefault();
    });
  }

  setupEngine() {
    this.engine = new BABYLON.Engine(this.canvas, true, {
      preserveDrawingBuffer: true,
      stencil: true,
      xrCompatible: true
    });
  }

  setupScene() {
    this.scene = new BABYLON.Scene(this.engine);
    this.scene.clearColor = new BABYLON.Color4(0.05, 0.05, 0.15, 1);
  }

  setupCamera() {
    this.camera = new BABYLON.ArcRotateCamera(
      'camera',
      Math.PI / 4,
      Math.PI / 3,
      150,
      BABYLON.Vector3.Zero(),
      this.scene
    );
    
    this.camera.attachControl(this.canvas, true);
    this.camera.wheelPrecision = 50;
    this.camera.minZ = 0.1;
    this.camera.lowerRadiusLimit = 20;
    this.camera.upperRadiusLimit = 500;

    this.camera.inputs.attached.pointers.buttons = [0, 1, 2];
    this.camera.panningSensibility = 1000;
    this.camera.pinchPrecision = 50;
    this.camera.pinchDeltaPercentage = 0.01;
    
    this.camera.inputs.attached.pointers.multiTouchPanning = true;
    this.camera.inputs.attached.pointers.multiTouchPanAndZoom = true;
  }

  setupLights() {
    const hemisphericLight = new BABYLON.HemisphericLight(
      'hemiLight',
      new BABYLON.Vector3(0, 1, 0),
      this.scene
    );
    hemisphericLight.intensity = 0.7;

    const directionalLight = new BABYLON.DirectionalLight(
      'dirLight',
      new BABYLON.Vector3(-1, -2, -1),
      this.scene
    );
    directionalLight.intensity = 0.5;
  }

  renderGraph() {
    // Créer un conteneur pour tout le graphe
    if (!this.graphContainer) {
      this.graphContainer = new BABYLON.TransformNode('graphContainer', this.scene);
      this.graphContainer.position = new BABYLON.Vector3(0, 0, 0);
    }
    
    const positions = this.computeLayout(this.currentLayout);
    this.renderNodes(positions);
    this.renderEdges(positions);
  }

  computeLayout(layoutType) {
    let layout;
    
    switch(layoutType) {
      case 'circular':
        layout = new CircularLayout(this.graph);
        break;
      case 'grid':
        layout = new GridLayout(this.graph);
        break;
      case 'sphere':
        layout = new SphereLayout(this.graph);
        break;
      case 'hierarchical':
        layout = new HierarchicalLayout(this.graph);
        break;
      case 'helix':
        layout = new HelixLayout(this.graph);
        break;
      case 'cube':
        layout = new CubeLayout(this.graph);
        break;
      case 'force-directed':
      default:
        layout = new ForceDirectedLayout(this.graph);
        break;
    }
    
    return layout.compute();
  }

  changeLayout(layoutType) {
    this.currentLayout = layoutType;
    
    this.nodes.forEach(mesh => mesh.dispose());
    this.edges.forEach(mesh => mesh.dispose());
    this.nodes.clear();
    this.edges = [];

    this.renderGraph();
    
    if (this.layoutPanel) {
      this.updateLayoutPanel();
    }
  }

  renderNodes(positions) {
    const nodeMaterial = new BABYLON.StandardMaterial('nodeMat', this.scene);
    nodeMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.6, 1);
    nodeMaterial.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
    nodeMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.2, 0.4);

    this.graph.nodes.forEach(node => {
      const position = positions.get(node.id);
      
      const sphere = BABYLON.MeshBuilder.CreateSphere(
        `node_${node.id}`,
        { diameter: 3 },
        this.scene
      );
      
      sphere.position = new BABYLON.Vector3(position.x, position.y, position.z);
      sphere.material = nodeMaterial;
      sphere.metadata = { nodeData: node };
      sphere.parent = this.graphContainer;

      this.createNodeLabel(sphere, node);

      this.nodes.set(node.id, sphere);
    });
  }

  createNodeLabel(nodeMesh, nodeData) {
    const plane = BABYLON.MeshBuilder.CreatePlane(
      `label_${nodeData.id}`,
      { width: 10, height: 2.5 },
      this.scene
    );

    plane.position = new BABYLON.Vector3(0, 2.5, 0);
    plane.parent = nodeMesh;
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    const advancedTexture = GUI.AdvancedDynamicTexture.CreateForMesh(
      plane,
      1024,
      256
    );

    const labelText = new GUI.TextBlock();
    labelText.text = nodeData.label || nodeData.id;
    labelText.color = 'white';
    labelText.fontSize = 72;
    labelText.fontWeight = '600';
    labelText.outlineWidth = 6;
    labelText.outlineColor = 'black';
    labelText.shadowBlur = 10;
    labelText.shadowOffsetX = 3;
    labelText.shadowOffsetY = 3;
    labelText.shadowColor = 'rgba(0, 0, 0, 0.6)';
    
    advancedTexture.addControl(labelText);
  }

  renderEdges(positions) {
    const edgeMaterial = new BABYLON.StandardMaterial('edgeMat', this.scene);
    edgeMaterial.diffuseColor = new BABYLON.Color3(0.5, 0.5, 0.5);
    edgeMaterial.alpha = 0.6;

    this.graph.edges.forEach(edge => {
      const sourcePos = positions.get(edge.source);
      const targetPos = positions.get(edge.target);

      if (!sourcePos || !targetPos) return;

      const points = [
        new BABYLON.Vector3(sourcePos.x, sourcePos.y, sourcePos.z),
        new BABYLON.Vector3(targetPos.x, targetPos.y, targetPos.z)
      ];

      const line = BABYLON.MeshBuilder.CreateTube(
        `edge_${edge.id}`,
        {
          path: points,
          radius: 0.2,
          cap: BABYLON.Mesh.CAP_ALL
        },
        this.scene
      );

      line.material = edgeMaterial;
      line.parent = this.graphContainer;
      this.edges.push(line);
    });
  }

  setupUI() {
    this.uiContainer = document.createElement('div');
    this.uiContainer.className = 'fixed top-6 left-6 right-6 flex justify-between items-start z-10 pointer-events-none';
    this.uiContainer.innerHTML = `
      <div class="flex gap-3">
        <div class="glass rounded-2xl p-4 pointer-events-auto" style="backdrop-filter: blur(20px);">
          <button id="btn-back" class="text-white/90 hover:text-white font-medium flex items-center gap-2 transition-colors">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
            </svg>
            Retour
          </button>
        </div>
        
        <div class="glass rounded-2xl p-4 pointer-events-auto">
          <button id="btn-layout" class="text-white/90 hover:text-white font-medium flex items-center gap-2 transition-colors">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z"/>
            </svg>
            Dispositions
          </button>
        </div>
      </div>
      
      <div class="flex flex-col gap-3 pointer-events-auto">
        <div class="glass rounded-2xl p-5">
          <div class="flex items-center gap-4 mb-4">
            <div class="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
              </svg>
            </div>
            <div>
              <div class="text-white/90 text-sm font-semibold">Graphe chargé</div>
              <div class="text-white/50 text-xs">${this.graph.metadata?.name || 'Sans nom'}</div>
            </div>
          </div>
          
          <div class="flex gap-3 mb-4">
            <div class="stat-badge flex-1">
              <div class="text-white/50 text-xs mb-1">Noeuds</div>
              <div class="text-white text-lg font-bold">${this.graph.nodes.length}</div>
            </div>
            <div class="stat-badge flex-1">
              <div class="text-white/50 text-xs mb-1">Arêtes</div>
              <div class="text-white text-lg font-bold">${this.graph.edges.length}</div>
            </div>
          </div>
          
          <button id="btn-vr" class="btn-glass w-full text-sm py-3 flex items-center justify-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
            Activer la VR
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(this.uiContainer);

    document.getElementById('btn-back').addEventListener('click', async () => {
      await this.dispose();
      this.onBack?.();
    });

    document.getElementById('btn-vr').addEventListener('click', () => {
      this.enterVR();
    });

    document.getElementById('btn-layout').addEventListener('click', () => {
      this.toggleLayoutPanel();
    });

    this.setupNodeSelection();
  }

  toggleLayoutPanel() {
    if (this.layoutPanel) {
      this.layoutPanel.remove();
      this.layoutPanel = null;
      return;
    }

    this.layoutPanel = document.createElement('div');
    this.layoutPanel.className = 'fixed top-24 left-6 glass rounded-2xl p-5 pointer-events-auto z-20';
    this.layoutPanel.style.maxWidth = '320px';
    this.layoutPanel.style.animation = 'fadeIn 0.3s ease-out';
    
    const layouts = [
      { id: 'force-directed', name: 'Force-Directed', icon: 'M13 10V3L4 14h7v7l9-11h-7z', desc: 'Simulation physique' },
      { id: 'circular', name: 'Circulaire', icon: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0z', desc: 'Disposition en cercle' },
      { id: 'sphere', name: 'Sphérique', icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z', desc: 'Distribution sphérique' },
      { id: 'grid', name: 'Grille', icon: 'M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z', desc: 'Grille régulière' },
      { id: 'hierarchical', name: 'Hiérarchique', icon: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z', desc: 'Niveaux hiérarchiques' },
      { id: 'helix', name: 'Hélice', icon: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15', desc: 'Spirale 3D' },
      { id: 'cube', name: 'Cube', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4', desc: 'Faces de cube' }
    ];

    this.layoutPanel.innerHTML = `
      <div class="flex items-center gap-3 mb-4">
        <svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z"/>
        </svg>
        <div>
          <div class="text-white font-semibold text-sm">Dispositions</div>
          <div class="text-white/50 text-xs">Choisissez un layout</div>
        </div>
      </div>
      
      <div class="space-y-2 max-h-96 overflow-y-auto pr-1" style="scrollbar-width: thin;">
        ${layouts.map(layout => `
          <button 
            class="layout-option w-full text-left p-3 rounded-xl transition-all ${this.currentLayout === layout.id ? 'bg-blue-500/20 border border-blue-400/50' : 'bg-white/5 border border-white/10 hover:bg-white/10'}"
            data-layout="${layout.id}"
          >
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg ${this.currentLayout === layout.id ? 'bg-blue-500/30' : 'bg-white/10'} flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 ${this.currentLayout === layout.id ? 'text-blue-300' : 'text-white/70'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${layout.icon}"/>
                </svg>
              </div>
              <div class="flex-1">
                <div class="text-white text-sm font-medium">${layout.name}</div>
                <div class="text-white/50 text-xs mt-0.5">${layout.desc}</div>
              </div>
              ${this.currentLayout === layout.id ? '<div class="text-blue-400 text-xs font-semibold">✓</div>' : ''}
            </div>
          </button>
        `).join('')}
      </div>
    `;

    document.body.appendChild(this.layoutPanel);

    this.layoutPanel.querySelectorAll('.layout-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const layoutId = btn.getAttribute('data-layout');
        this.changeLayout(layoutId);
        this.toggleLayoutPanel();
      });
    });
  }

  updateLayoutPanel() {
    if (this.layoutPanel) {
      this.layoutPanel.remove();
      this.layoutPanel = null;
    }
  }

  setupNodeSelection() {
    this.scene.onPointerObservable.add((pointerInfo) => {
      if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERDOWN) {
        const pickResult = pointerInfo.pickInfo;
        
        if (pickResult.hit && pickResult.pickedMesh) {
          const mesh = pickResult.pickedMesh;
          
          if (mesh.metadata && mesh.metadata.nodeData) {
            this.selectNode(mesh);
          } else {
            this.deselectNode();
          }
        } else {
          this.deselectNode();
        }
      }
    });
  }

  selectNode(mesh) {
    if (this.selectedNodeMesh) {
      const oldMaterial = new BABYLON.StandardMaterial('nodeMat', this.scene);
      oldMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.6, 1);
      oldMaterial.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
      oldMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.2, 0.4);
      this.selectedNodeMesh.material = oldMaterial;
    }

    this.selectedNodeMesh = mesh;
    
    const highlightMaterial = new BABYLON.StandardMaterial('highlightMat', this.scene);
    highlightMaterial.diffuseColor = new BABYLON.Color3(1, 0.8, 0.2);
    highlightMaterial.emissiveColor = new BABYLON.Color3(0.8, 0.6, 0.1);
    mesh.material = highlightMaterial;

    this.showNodeInfo(mesh.metadata.nodeData);
  }

  deselectNode() {
    if (this.selectedNodeMesh) {
      const nodeMaterial = new BABYLON.StandardMaterial('nodeMat', this.scene);
      nodeMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.6, 1);
      nodeMaterial.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
      nodeMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.2, 0.4);
      this.selectedNodeMesh.material = nodeMaterial;
      this.selectedNodeMesh = null;
    }

    this.hideNodeInfo();
  }

  showNodeInfo(nodeData) {
    this.hideNodeInfo();

    this.nodeInfoPanel = document.createElement('div');
    this.nodeInfoPanel.className = 'fixed bottom-6 left-1/2 transform -translate-x-1/2 glass rounded-2xl p-6 pointer-events-auto z-20';
    this.nodeInfoPanel.style.maxWidth = '500px';
    this.nodeInfoPanel.style.minWidth = '400px';
    this.nodeInfoPanel.style.animation = 'slideUp 0.3s ease-out';

    const connections = this.graph.getConnectedNodes(nodeData.id);
    const edges = this.graph.getNodeEdges(nodeData.id);

    this.nodeInfoPanel.innerHTML = `
      <div class="flex items-start justify-between mb-4">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <div>
            <div class="text-white font-bold text-lg">${nodeData.label || nodeData.id}</div>
            <div class="text-white/50 text-sm">ID: ${nodeData.id}</div>
          </div>
        </div>
        <button id="btn-close-info" class="text-white/70 hover:text-white transition-colors">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>

      <div class="grid grid-cols-2 gap-3 mb-4">
        <div class="stat-badge">
          <div class="text-white/50 text-xs mb-1">Connexions</div>
          <div class="text-white text-xl font-bold">${connections.length}</div>
        </div>
        <div class="stat-badge">
          <div class="text-white/50 text-xs mb-1">Arêtes</div>
          <div class="text-white text-xl font-bold">${edges.length}</div>
        </div>
      </div>

      ${Object.keys(nodeData.attributes || {}).length > 0 ? `
        <div class="glass-dark rounded-xl p-4 mb-4">
          <div class="text-white/70 text-xs font-semibold uppercase tracking-wider mb-3">Attributs</div>
          <div class="space-y-2">
            ${Object.entries(nodeData.attributes).map(([key, value]) => `
              <div class="flex justify-between items-center">
                <span class="text-white/60 text-sm">${key}</span>
                <span class="text-white text-sm font-medium">${value}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${connections.length > 0 ? `
        <div class="glass-dark rounded-xl p-4">
          <div class="text-white/70 text-xs font-semibold uppercase tracking-wider mb-3">Noeuds connectés</div>
          <div class="flex flex-wrap gap-2 max-h-32 overflow-y-auto" style="scrollbar-width: thin;">
            ${connections.map(conn => `
              <span class="px-3 py-1.5 bg-blue-500/20 border border-blue-400/30 rounded-lg text-white/90 text-xs font-medium">
                ${conn.label || conn.id}
              </span>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <style>
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translate(-50%, 20px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }
      </style>
    `;

    document.body.appendChild(this.nodeInfoPanel);

    document.getElementById('btn-close-info').addEventListener('click', () => {
      this.deselectNode();
    });
  }

  hideNodeInfo() {
    if (this.nodeInfoPanel) {
      this.nodeInfoPanel.remove();
      this.nodeInfoPanel = null;
    }
  }

  setupVR() {
    console.log('[GraphVisualizer] Initialisation du VR Controller');
    this.vrController = new VRController(this.scene, this.camera);
    this.nodeInteraction = new NodeInteraction(this.scene, this.nodes, this.graph);
    
    // Activer les interactions desktop par défaut
    this.nodeInteraction.enableDesktopInteraction();
    
    // Callback quand on sort de VR
    this.vrController.onExitVR = () => {
      this.onExitVRMode();
    };
    
    // S'assurer que la scène est complètement rendue avant de permettre l'entrée en VR
    this.scene.executeWhenReady(() => {
      console.log('[GraphVisualizer] Scène prête pour la VR');
    });
  }

  async enterVR() {
    console.log('[GraphVisualizer] Demande d\'entrée en VR');
    
    // Attendre que la scène soit prête
    if (!this.scene.isReady()) {
      console.log('[GraphVisualizer] En attente que la scène soit prête...');
      await new Promise(resolve => {
        this.scene.executeWhenReady(() => {
          console.log('[GraphVisualizer] Scène maintenant prête');
          resolve();
        });
      });
    }
    
    try {
      await this.vrController.enterVR();
      
      // Connecter le système d'interaction des nœuds au contrôleur VR
      this.vrController.setNodeInteraction(this.nodeInteraction);
      this.vrController.setGraphContainer(this.graphContainer);
      this.nodeInteraction.enableVRInteraction(this.vrController);
      
      // Afficher overlay d'information
      this.showVRModeOverlay();
      
      console.log('[GraphVisualizer] Entrée VR réussie');
    } catch (error) {
      console.error('[GraphVisualizer] Erreur lors du passage en VR:', error);
      alert('Erreur VR: ' + error.message + '\n\nVérifiez la console (F12) pour plus de détails.');
    }
  }

  showVRModeOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'vr-mode-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(5, 10, 25, 0.95);
      border: 2px solid rgba(100, 200, 255, 0.5);
      border-radius: 20px;
      padding: 40px 60px;
      z-index: 10000;
      backdrop-filter: blur(20px);
      text-align: center;
      max-width: 500px;
    `;
    
    overlay.innerHTML = `
      <div style="color: rgb(100, 200, 255); font-size: 48px; margin-bottom: 20px;">🥽</div>
      <h2 style="color: white; font-size: 24px; margin-bottom: 15px; font-weight: 600;">Mode VR Actif</h2>
      <p style="color: rgba(200, 220, 255, 0.8); font-size: 16px; line-height: 1.6;">
        L'expérience se déroule dans votre casque VR.<br>
        Les contrôles du navigateur sont désactivés.
      </p>
      <p style="color: rgba(150, 200, 255, 0.6); font-size: 14px; margin-top: 20px;">
        Utilisez la porte "SORTIE VR" dans le casque pour revenir
      </p>
    `;
    
    document.body.appendChild(overlay);
  }

  hideVRModeOverlay() {
    const overlay = document.getElementById('vr-mode-overlay');
    if (overlay) {
      overlay.remove();
    }
  }

  onExitVRMode() {
    console.log('[GraphVisualizer] Sortie du mode VR');
    this.hideVRModeOverlay();
    this.nodeInteraction.disableVRInteraction();
  }

  async dispose() {
    if (this.engine) {
      this.engine.stopRenderLoop();
    }

    if (this.vrController) {
      await this.vrController.dispose();
      this.vrController = null;
    }

    if (this.nodeInteraction) {
      this.nodeInteraction.dispose();
      this.nodeInteraction = null;
    }

    if (this.uiContainer) {
      this.uiContainer.remove();
      this.uiContainer = null;
    }

    if (this.layoutPanel) {
      this.layoutPanel = null;
    }

    if (this.nodeInfoPanel) {
      this.nodeInfoPanel = null;
    }

    if (this.scene) {
      this.scene.dispose();
      this.scene = null;
    }

    if (this.engine) {
      this.engine.dispose();
      this.engine = null;
    }

    // Nettoyer toutes les références pour permettre la réinitialisation
    this.nodes.clear();
    this.edges = [];
    this.camera = null;
    this.selectedNodeMesh = null;

    this.canvas.classList.add('hidden');
    document.getElementById('app').style.display = 'block';
  }
}
