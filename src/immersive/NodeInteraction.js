import * as BABYLON from '@babylonjs/core';
import * as GUI from '@babylonjs/gui';

export class NodeInteraction {
  constructor(scene, nodes, graph) {
    this.scene = scene;
    this.nodes = nodes;
    this.graph = graph;
    this.selectedNode = null;
    this.infoPanel = null;
    this.infoPanelMesh = null;
    this.vrEnabled = false;
  }

  enableVRInteraction(vrController) {
    this.vrEnabled = true;
    console.log('[NodeInteraction] Mode VR activé');
  }

  disableVRInteraction() {
    this.vrEnabled = false;
    this.deselectNode();
    console.log('[NodeInteraction] Mode VR désactivé');
  }

  enableDesktopInteraction() {
    this.scene.onPointerObservable.add((pointerInfo) => {
      // Ignorer les interactions si en mode VR
      if (this.vrEnabled) return;
      
      if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERDOWN) {
        const pickResult = this.scene.pick(
          this.scene.pointerX,
          this.scene.pointerY
        );

        if (pickResult.hit && pickResult.pickedMesh) {
          this.handleNodeSelection(pickResult.pickedMesh);
        }
      }
    });
  }

  handleNodeSelection(mesh) {
    if (!mesh.metadata || !mesh.metadata.nodeData) return;

    const nodeData = mesh.metadata.nodeData;

    if (this.selectedNode === mesh) {
      this.deselectNode();
      return;
    }

    this.deselectNode();
    this.selectNode(mesh, nodeData);
  }

  selectNode(mesh, nodeData) {
    this.selectedNode = mesh;

    const highlightMaterial = new BABYLON.StandardMaterial('highlightMat', this.scene);
    highlightMaterial.diffuseColor = new BABYLON.Color3(1, 0.8, 0.2);
    highlightMaterial.emissiveColor = new BABYLON.Color3(0.5, 0.4, 0.1);
    mesh.material = highlightMaterial;

    this.showNodeInfo(mesh, nodeData);
  }

  deselectNode() {
    if (!this.selectedNode) return;

    const nodeMaterial = new BABYLON.StandardMaterial('nodeMat', this.scene);
    nodeMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.6, 1);
    nodeMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.2, 0.4);
    this.selectedNode.material = nodeMaterial;

    this.hideNodeInfo();
    this.selectedNode = null;
  }

  showNodeInfo(mesh, nodeData) {
    if (this.vrEnabled) {
      this.showVRNodeInfo(mesh, nodeData);
    } else {
      this.showDesktopNodeInfo(mesh, nodeData);
    }
  }

  showDesktopNodeInfo(mesh, nodeData) {
    const advancedTexture = GUI.AdvancedDynamicTexture.CreateFullscreenUI('UI');

    const panel = new GUI.Rectangle();
    panel.width = '300px';
    panel.height = '200px';
    panel.cornerRadius = 10;
    panel.color = 'white';
    panel.thickness = 2;
    panel.background = 'rgba(0, 0, 0, 0.7)';
    advancedTexture.addControl(panel);

    const text = new GUI.TextBlock();
    text.text = this.formatNodeInfo(nodeData);
    text.color = 'white';
    text.fontSize = 16;
    text.textWrapping = true;
    panel.addControl(text);

    panel.linkWithMesh(mesh);
    panel.linkOffsetY = -80;

    this.infoPanel = { panel, texture: advancedTexture };
  }

  showVRNodeInfo(mesh, nodeData) {
    const plane = BABYLON.MeshBuilder.CreatePlane(
      'vrInfoPanel',
      { width: 12, height: 8 },
      this.scene
    );

    // Position absolue dans le monde, pas relative au parent
    const worldMatrix = mesh.getWorldMatrix();
    const worldPosition = BABYLON.Vector3.TransformCoordinates(BABYLON.Vector3.Zero(), worldMatrix);
    
    plane.position = worldPosition.clone();
    plane.position.y += 8;
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    const advancedTexture = GUI.AdvancedDynamicTexture.CreateForMesh(
      plane,
      1024,
      682
    );

    const mainContainer = new GUI.Rectangle();
    mainContainer.width = 1;
    mainContainer.height = 1;
    mainContainer.cornerRadius = 20;
    mainContainer.color = 'rgba(100, 200, 255, 0.3)';
    mainContainer.thickness = 3;
    mainContainer.background = 'rgba(10, 15, 35, 0.95)';
    advancedTexture.addControl(mainContainer);

    const headerBg = new GUI.Rectangle();
    headerBg.width = 1;
    headerBg.height = '120px';
    headerBg.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
    headerBg.cornerRadius = 20;
    headerBg.thickness = 0;
    headerBg.background = 'linear-gradient(180deg, rgba(100, 150, 255, 0.3) 0%, transparent 100%)';
    mainContainer.addControl(headerBg);

    const title = new GUI.TextBlock();
    title.text = nodeData.label || nodeData.id;
    title.color = 'white';
    title.fontSize = 60;
    title.fontWeight = 'bold';
    title.textVerticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
    title.top = 20;
    mainContainer.addControl(title);

    const subtitle = new GUI.TextBlock();
    subtitle.text = `ID: ${nodeData.id}`;
    subtitle.color = 'rgba(200, 220, 255, 0.7)';
    subtitle.fontSize = 32;
    subtitle.textVerticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
    subtitle.top = 90;
    mainContainer.addControl(subtitle);

    const connections = this.graph.getConnectedNodes(nodeData.id);
    const edges = this.graph.getNodeEdges(nodeData.id);

    const statsContainer = new GUI.StackPanel();
    statsContainer.width = '90%';
    statsContainer.height = '150px';
    statsContainer.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
    statsContainer.top = 160;
    statsContainer.isVertical = false;
    statsContainer.spacing = 20;
    mainContainer.addControl(statsContainer);

    const statBox1 = this.createStatBox('Connexions', connections.length.toString());
    const statBox2 = this.createStatBox('Arêtes', edges.length.toString());
    statsContainer.addControl(statBox1);
    statsContainer.addControl(statBox2);

    let yOffset = 330;

    if (nodeData.attributes && Object.keys(nodeData.attributes).length > 0) {
      const attribTitle = new GUI.TextBlock();
      attribTitle.text = 'ATTRIBUTS';
      attribTitle.color = 'rgba(150, 180, 255, 0.8)';
      attribTitle.fontSize = 28;
      attribTitle.fontWeight = 'bold';
      attribTitle.textVerticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
      attribTitle.top = yOffset;
      attribTitle.textHorizontalAlignment = GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
      attribTitle.left = 40;
      mainContainer.addControl(attribTitle);

      yOffset += 50;

      for (const [key, value] of Object.entries(nodeData.attributes)) {
        const attrText = new GUI.TextBlock();
        attrText.text = `${key}: ${value}`;
        attrText.color = 'rgba(220, 230, 255, 0.9)';
        attrText.fontSize = 32;
        attrText.textVerticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
        attrText.top = yOffset;
        attrText.textHorizontalAlignment = GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
        attrText.left = 60;
        mainContainer.addControl(attrText);
        yOffset += 45;

        if (yOffset > 600) break;
      }
    }

    this.infoPanelMesh = plane;
    this.infoPanel = { texture: advancedTexture };
  }

  createStatBox(label, value) {
    const container = new GUI.Rectangle();
    container.width = '300px';
    container.height = '150px';
    container.cornerRadius = 15;
    container.thickness = 2;
    container.color = 'rgba(100, 180, 255, 0.4)';
    container.background = 'rgba(20, 40, 80, 0.6)';

    const valueText = new GUI.TextBlock();
    valueText.text = value;
    valueText.color = 'rgba(100, 200, 255, 1)';
    valueText.fontSize = 56;
    valueText.fontWeight = 'bold';
    valueText.top = -20;
    container.addControl(valueText);

    const labelText = new GUI.TextBlock();
    labelText.text = label;
    labelText.color = 'rgba(180, 200, 255, 0.7)';
    labelText.fontSize = 28;
    labelText.top = 40;
    container.addControl(labelText);

    return container;
  }

  hideNodeInfo() {
    if (this.infoPanel) {
      this.infoPanel.texture.dispose();
      this.infoPanel = null;
    }
    if (this.infoPanelMesh) {
      this.infoPanelMesh.dispose();
      this.infoPanelMesh = null;
    }
  }

  formatNodeInfo(nodeData) {
    const connections = this.graph.getConnectedNodes(nodeData.id);
    
    let info = `ID: ${nodeData.id}\n`;
    info += `Label: ${nodeData.label}\n`;
    info += `Connexions: ${connections.length}\n`;
    
    if (nodeData.attributes && Object.keys(nodeData.attributes).length > 0) {
      info += '\nAttributs:\n';
      for (const [key, value] of Object.entries(nodeData.attributes)) {
        info += `  ${key}: ${value}\n`;
      }
    }

    return info;
  }

  dispose() {
    this.deselectNode();
  }
}
