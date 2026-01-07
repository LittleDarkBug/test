export class HierarchicalLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      levelHeight: options.levelHeight || 20,
      nodeSpacing: options.nodeSpacing || 15
    };
  }

  compute() {
    const positions = new Map();
    const levels = this.buildHierarchy();

    levels.forEach((levelNodes, levelIndex) => {
      const width = (levelNodes.length - 1) * this.options.nodeSpacing;
      
      levelNodes.forEach((node, nodeIndex) => {
        positions.set(node.id, {
          x: nodeIndex * this.options.nodeSpacing - width / 2,
          y: levelIndex * this.options.levelHeight,
          z: 0
        });
      });
    });

    return positions;
  }

  buildHierarchy() {
    const visited = new Set();
    const levels = [];
    
    const rootNodes = this.graph.nodes.filter(node => {
      const incomingEdges = this.graph.edges.filter(e => e.target === node.id);
      return incomingEdges.length === 0;
    });

    if (rootNodes.length === 0) {
      levels.push(this.graph.nodes.slice(0, Math.ceil(this.graph.nodes.length / 3)));
      return levels;
    }

    let currentLevel = rootNodes;
    
    while (currentLevel.length > 0 && levels.length < 10) {
      levels.push(currentLevel);
      currentLevel.forEach(node => visited.add(node.id));

      const nextLevel = [];
      currentLevel.forEach(node => {
        const children = this.graph.edges
          .filter(e => e.source === node.id && !visited.has(e.target))
          .map(e => this.graph.getNode(e.target))
          .filter(n => n && !visited.has(n.id));
        
        nextLevel.push(...children);
      });

      currentLevel = [...new Set(nextLevel)];
    }

    const unvisited = this.graph.nodes.filter(n => !visited.has(n.id));
    if (unvisited.length > 0) {
      levels.push(unvisited);
    }

    return levels;
  }
}
