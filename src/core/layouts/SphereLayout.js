export class SphereLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      radius: options.radius || 40
    };
  }

  compute() {
    const positions = new Map();
    const nodeCount = this.graph.nodes.length;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    const angleIncrement = Math.PI * 2 * goldenRatio;

    this.graph.nodes.forEach((node, index) => {
      const t = index / nodeCount;
      const inclination = Math.acos(1 - 2 * t);
      const azimuth = angleIncrement * index;

      const x = this.options.radius * Math.sin(inclination) * Math.cos(azimuth);
      const y = this.options.radius * Math.sin(inclination) * Math.sin(azimuth);
      const z = this.options.radius * Math.cos(inclination);

      positions.set(node.id, { x, y, z });
    });

    return positions;
  }
}
