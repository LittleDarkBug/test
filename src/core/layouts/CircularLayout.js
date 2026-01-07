export class CircularLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      radius: options.radius || 50,
      height: options.height || 0
    };
  }

  compute() {
    const positions = new Map();
    const nodeCount = this.graph.nodes.length;
    const angleStep = (2 * Math.PI) / nodeCount;

    this.graph.nodes.forEach((node, index) => {
      const angle = index * angleStep;
      positions.set(node.id, {
        x: this.options.radius * Math.cos(angle),
        y: this.options.height,
        z: this.options.radius * Math.sin(angle)
      });
    });

    return positions;
  }
}
