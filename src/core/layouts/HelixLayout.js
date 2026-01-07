export class HelixLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      radius: options.radius || 30,
      height: options.height || 100,
      turns: options.turns || 3
    };
  }

  compute() {
    const positions = new Map();
    const nodeCount = this.graph.nodes.length;
    const heightStep = this.options.height / nodeCount;
    const angleStep = (this.options.turns * 2 * Math.PI) / nodeCount;

    this.graph.nodes.forEach((node, index) => {
      const angle = index * angleStep;
      const height = index * heightStep - this.options.height / 2;

      positions.set(node.id, {
        x: this.options.radius * Math.cos(angle),
        y: height,
        z: this.options.radius * Math.sin(angle)
      });
    });

    return positions;
  }
}
