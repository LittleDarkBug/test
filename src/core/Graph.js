export class Graph {
  constructor(data) {
    this.nodes = data.nodes || [];
    this.edges = data.edges || [];
    this.metadata = data.metadata || {};
  }

  getNode(id) {
    return this.nodes.find(node => node.id === id);
  }

  getNodeEdges(nodeId) {
    return this.edges.filter(edge => 
      edge.source === nodeId || edge.target === nodeId
    );
  }

  getConnectedNodes(nodeId) {
    const edges = this.getNodeEdges(nodeId);
    const connectedIds = new Set();
    
    edges.forEach(edge => {
      if (edge.source === nodeId) connectedIds.add(edge.target);
      if (edge.target === nodeId) connectedIds.add(edge.source);
    });
    
    return Array.from(connectedIds).map(id => this.getNode(id));
  }

  validate() {
    if (!Array.isArray(this.nodes) || this.nodes.length === 0) {
      throw new Error('Le graphe doit contenir au moins un noeud');
    }

    const nodeIds = new Set(this.nodes.map(n => n.id));
    
    this.edges.forEach(edge => {
      if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
        throw new Error(`Arête invalide: ${edge.source} -> ${edge.target}`);
      }
    });

    return true;
  }

  getStatistics() {
    return {
      nodeCount: this.nodes.length,
      edgeCount: this.edges.length,
      density: this.edges.length / (this.nodes.length * (this.nodes.length - 1) / 2)
    };
  }
}
